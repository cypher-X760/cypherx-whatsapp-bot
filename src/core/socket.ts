import { Boom } from '@hapi/boom'
import makeWASocket, {
	Browsers,
	DisconnectReason,
	downloadMediaMessage,
	fetchLatestWaWebVersion,
	isLidUser,
	jidNormalizedUser,
	makeCacheableSignalKeyStore,
	type AnyMessageContent,
	type BaileysEventMap,
	type GroupMetadata,
	type MiscMessageGenerationOptions,
	type WAMessage,
	type WAMessageKey,
	type proto
} from 'baileys'
import chalk from 'chalk'
import pino from 'pino'
import sharp from 'sharp'
import qrTerminal from 'qrcode-terminal'
import { config } from '../config.js'
import { User } from '../db/models.js'
import { processStatusMessages } from './status-processor.js'
import { sentByBot } from './sent.js'
import { fetchBuffer } from '../lib/http.js'
import { userPart } from '../lib/utils.js'
import type { Client, ClientHelpers } from '../types.js'
import { useMongoAuthState, type AuthCollection } from './auth-state.js'
import { TtlCache } from './cache.js'

const logger = pino({ level: config.logLevel })

// Neutral, locally generated fallback. Avoids a third-party Pinterest request and legacy anime artwork.
const DEFAULT_AVATAR = sharp(Buffer.from(
	'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">' +
	'<rect width="512" height="512" rx="64" fill="#101827"/>' +
	'<circle cx="256" cy="256" r="174" fill="none" stroke="#263B5B" stroke-width="12"/>' +
	'<path d="M340 166a126 126 0 1 0 0 180" fill="none" stroke="#398BFF" stroke-width="26" stroke-linecap="round"/>' +
	'<path d="M340 166h-58m58 0v58" fill="none" stroke="#E6EDF7" stroke-width="18" stroke-linecap="round"/>' +
	'<text x="256" y="292" text-anchor="middle" font-family="sans-serif" font-size="112" font-weight="700" fill="#E6EDF7">C</text>' +
	'</svg>'
)).png().toBuffer()

/** Shared status for the web QR page. */
export const connectionState = {
	status: 'connecting' as 'connecting' | 'open' | 'close',
	qr: null as string | null,
	pairingCode: null as string | null
}

// Caches live outside the socket so they survive reconnects.
const groupCache = new TtlCache(5 * 60_000, 1_000)
const msgRetryCounterCache = new TtlCache(10 * 60_000)
/** Recent messages, so Baileys can re-send them when a recipient asks for a retry. */
const recentMessages = new TtlCache(30 * 60_000, 2_000)
/** Recently received status IDs and authors, retained only for deletion detection. */
const statusCache = new TtlCache(24 * 60 * 60_000, 2_000)
const rememberMessage = (msg: WAMessage | undefined) => {
	if (msg?.key.id && msg.message) recentMessages.set(`${msg.key.remoteJid}:${msg.key.id}`, msg.message)
}

interface StartOptions {
	onMessages: (client: Client, messages: WAMessage[]) => void
	onParticipants: (client: Client, update: BaileysEventMap['group-participants.update']) => void
	onReady?: (client: Client) => void
	/** Override where the session is stored (used by tests; defaults to MongoDB). */
	authCollection?: AuthCollection
}

let reconnectAttempts = 0
let current: Client | null = null
let reconnectTimer: ReturnType<typeof setTimeout> | undefined
let startInFlight: Promise<Client> | undefined

export const getClient = () => current

const createSocket = async (options: StartOptions): Promise<Client> => {
	connectionState.status = 'connecting'
	connectionState.qr = null
	connectionState.pairingCode = null
	const { state, saveCreds, clearState, migrated } = await useMongoAuthState(config.sessionId, options.authCollection)
	if (migrated) console.log(chalk.green('[auth] Imported your existing session from the old version, no need to re-link.'))

	const waVersionInfo = await fetchLatestWaWebVersion({
		signal: AbortSignal.timeout(10_000)
	})

	if (!waVersionInfo.isLatest) {
		const detail = waVersionInfo.error instanceof Error ? `: ${waVersionInfo.error.message}` : ''
		throw new Error(`[connection] Could not fetch the current WhatsApp Web version${detail}`)
	}

	console.log(`[connection] Using WhatsApp Web version ${waVersionInfo.version.join('.')}`)

	const sock = makeWASocket({
		version: waVersionInfo.version,
		auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) },
		logger,
		browser: Browsers.macOS('Chrome'),
		markOnlineOnConnect: false,
		syncFullHistory: false,
		generateHighQualityLinkPreview: false,
		msgRetryCounterCache,
		getMessage: async (key: WAMessageKey) => recentMessages.get<proto.IMessage>(`${key.remoteJid}:${key.id}`),
		cachedGroupMetadata: async jid => groupCache.get<GroupMetadata>(jid)
	})

	// Remember everything we send (for retries) and mark it as ours.
	const send = sock.sendMessage.bind(sock)
	sock.sendMessage = (async (jid: string, content: AnyMessageContent, options?: MiscMessageGenerationOptions) => {
		// Baileys has no upload time limit by default, so a stalled media upload would hang
		// the command forever with no error. Fail after 2 minutes instead.
		const sent = await send(jid, content, { mediaUploadTimeoutMs: 120_000, ...options })
		if (sent?.key.id) sentByBot.set(sent.key.id, true)
		rememberMessage(sent)
		return sent
	}) as typeof send

	const helpers: ClientHelpers = {
		sendText: (jid, text, quoted, mentions) => sock.sendMessage(jid, { text, mentions }, { quoted }),

		downloadMedia: ({ raw }) =>
			downloadMediaMessage(raw, 'buffer', {}, { logger, reuploadRequest: sock.updateMediaMessage }) as Promise<Buffer>,

		toPn: async jid => {
			if (!jid) return undefined
			if (!isLidUser(jid)) return jidNormalizedUser(jid)
			const pn = await sock.signalRepository.lidMapping.getPNForLID(jid).catch(() => null)
			return pn ? jidNormalizedUser(pn) : undefined
		},

		getName: async jid => {
			const pn = await helpers.toPn(jid)
			const ids = [jidNormalizedUser(jid), pn].filter((id): id is string => Boolean(id))
			const doc = await User.findOne({ id: { $in: ids } }).lean()
			return doc?.name || userPart(pn ?? jid)
		},

		getGroupMetadata: async jid => {
			const cached = groupCache.get<GroupMetadata>(jid)
			if (cached) return cached
			const metadata = await sock.groupMetadata(jid)
			groupCache.set(jid, metadata)
			return metadata
		},

		getAvatar: async jid => {
			const url = await sock.profilePictureUrl(jid, 'image').catch(() => undefined)
			if (!url) return DEFAULT_AVATAR
			return fetchBuffer(url).catch(() => DEFAULT_AVATAR)
		}
	}
	const client = Object.assign(sock, helpers) as Client
	current = client

	client.ev.on('creds.update', saveCreds)

	// Keep the group cache fresh instead of refetching metadata on every message.
	client.ev.on('groups.update', updates => {
		for (const u of updates) if (u.id) groupCache.del(u.id)
	})
	client.ev.on('group-participants.update', update => {
		groupCache.del(update.id)
		options.onParticipants(client, update)
	})

	client.ev.on('messages.upsert', async ({ messages, type }) => {
		for (const msg of messages) rememberMessage(msg)

		if (type !== 'notify') return

		await processStatusMessages(client, messages)
		options.onMessages(client, messages)
	})

	let pairingRequested = false
	client.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
		// Ignore delayed events from a socket that has already been replaced.
		if (current !== client) return
		if (qr) {
			connectionState.qr = qr
			if (config.pairingNumber && !client.authState.creds.registered && !pairingRequested) {
				pairingRequested = true
				try {
					const code = await client.requestPairingCode(config.pairingNumber)
					connectionState.pairingCode = code
					console.log(chalk.cyan(`\n[pairing] On your phone: Linked devices > Link with phone number, then enter: ${chalk.bold(code)}\n`))
				} catch (err) {
					console.error('[pairing] Could not get a pairing code:', err)
				}
			} else if (!config.pairingNumber) {
				console.log(chalk.cyan('[qr] Scan this QR in WhatsApp > Linked devices (it is also served at /qr):'))
				qrTerminal.generate(qr, { small: true })
			}
		}

		if (connection) connectionState.status = connection === 'open' ? 'open' : connection === 'close' ? 'close' : 'connecting'

		if (connection === 'open') {
			if (reconnectTimer) {
				clearTimeout(reconnectTimer)
				reconnectTimer = undefined
			}
			reconnectAttempts = 0
			connectionState.qr = null
			connectionState.pairingCode = null
			console.log(chalk.green(`[connection] Connected as ${client.user?.name ?? ''} (${userPart(client.user?.id ?? '')})`))
			options.onReady?.(client)
			return
		}

		if (connection !== 'close') return
		connectionState.qr = null
		connectionState.pairingCode = null
		const code = (lastDisconnect?.error as Boom | undefined)?.output?.statusCode
		const restart = (delayMs: number) => {
			if (reconnectTimer) clearTimeout(reconnectTimer)
			reconnectTimer = setTimeout(() => {
				reconnectTimer = undefined
				void startSocket(options).catch(err => console.error('[connection] Restart failed:', err))
			}, delayMs)
		}

		switch (code) {
			case DisconnectReason.restartRequired:
				// Normal right after linking a device.
				console.log('[connection] Restart required, reconnecting...')
				restart(100)
				break
			case DisconnectReason.loggedOut:
				console.log(chalk.red('[connection] Logged out from WhatsApp. Clearing the session; link the bot again.'))
				await clearState()
				restart(1_000)
				break
			case DisconnectReason.forbidden:
				current = null
				console.log(chalk.red('[connection] WhatsApp refused the connection (403). The number may be banned or restricted. Not reconnecting.'))
				break
			case DisconnectReason.connectionReplaced:
				current = null
				console.log(
					chalk.red('[connection] Another instance logged in with this session (440). Stop the other instance, then restart this one. Not reconnecting.')
				)
				break
			default: {
				// Includes 500 ("bad session"): under Bun, plain network failures are also reported as 500,
				// so it is retried instead of treated as fatal. The session is never wiped automatically.
				reconnectAttempts++
				const delay = Math.min(60_000, 2_000 * 2 ** Math.min(reconnectAttempts - 1, 5))
				const reason = lastDisconnect?.error?.message ? `: ${lastDisconnect.error.message}` : ''
				console.log(`[connection] Closed (${code ?? 'unknown'}${reason}), reconnecting in ${delay / 1000}s...`)
				const sessionProblem = code === DisconnectReason.badSession || code === DisconnectReason.multideviceMismatch
				if (sessionProblem && reconnectAttempts >= 5) {
					console.log(
						chalk.yellow(
							'[connection] Still failing. If your internet is fine, the saved session may be broken: run "bun run reset-session" and link again.'
						)
					)
				}
				restart(delay)
			}
		}
	})

	return client
}


/** Ensure only one MongoDB auth load/socket creation is in flight at a time. */
export const startSocket = async (options: StartOptions): Promise<Client> => {
	if (startInFlight) return startInFlight
	const pending = createSocket(options)
	startInFlight = pending
	try {
		return await pending
	} finally {
		if (startInFlight === pending) startInFlight = undefined
	}
}
