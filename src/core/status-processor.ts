import type { WAMessage } from 'baileys'
import type { Client } from '../types.js'
import { config } from '../config.js'
import { StatusRecord } from '../db/models.js'
import { getStatusPreferences } from '../db/preferences.js'
import { userPart } from '../lib/utils.js'
import { isProcessableStatus, STATUS_JID } from './status-filter.js'

const STATUS_LIFETIME_MS = 24 * 60 * 60 * 1000
const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000
const processing = new Set<string>()

const getStatusTimestamp = (msg: WAMessage): Date | null => {
	const timestamp = msg.messageTimestamp
	const seconds = typeof timestamp === 'number'
		? timestamp
		: timestamp?.toNumber()

	if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return null

	const date = new Date(seconds * 1000)
	const now = Date.now()

	if (date.getTime() > now + MAX_FUTURE_SKEW_MS) return null
	if (now - date.getTime() >= STATUS_LIFETIME_MS) return null

	return date
}

const processOneStatus = async (client: Client, msg: WAMessage): Promise<void> => {
	const { key } = msg
	const statusId = key.id
	const author = key.participant

	if (!isProcessableStatus(msg, [client.user?.id, client.user?.lid])) return
	if (!statusId || !author) return

	const timestamp = getStatusTimestamp(msg)
	if (!timestamp) return

	const lockId = `${config.sessionId}:${statusId}:${author}`
	if (processing.has(lockId)) return

	processing.add(lockId)

	try {
		const preferences = await getStatusPreferences()
		const initialState = (enabled: boolean) => enabled ? 'pending' : 'skipped'

		let record

		try {
			record = await StatusRecord.findOneAndUpdate(
				{ sessionId: config.sessionId, statusId, author },
				{
					$setOnInsert: {
						sessionId: config.sessionId,
						statusId,
						author,
						timestamp,
						expiresAt: new Date(timestamp.getTime() + STATUS_LIFETIME_MS),
						viewState: initialState(preferences.autoView),
						reactionState: initialState(preferences.autoReact)
					}
				},
				{ upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
			).lean()
		} catch (err) {
			console.error('[status] Could not save status record:', err)
			return
		}

		if (!record) return

		const messageKey = {
			remoteJid: STATUS_JID,
			id: statusId,
			participant: author,
			fromMe: false
		}

		if (record.viewState === 'pending') {
			try {
				await client.readMessages([messageKey])
				await StatusRecord.updateOne(
					{ sessionId: config.sessionId, statusId, author, viewState: 'pending' },
					{ $set: { viewState: 'done' } }
				)
				console.log(`[status] Viewed ${statusId} from ${userPart(author)}.`)
			} catch (err) {
				console.error('[status] Could not view status:', err)
			}
		}

		if (record.reactionState === 'pending') {
			try {
				await client.sendMessage(
					STATUS_JID,
					{ react: { text: '❤️', key: messageKey } },
					{ statusJidList: [author] }
				)
				await StatusRecord.updateOne(
					{ sessionId: config.sessionId, statusId, author, reactionState: 'pending' },
					{ $set: { reactionState: 'done' } }
				)
				console.log(`[status] Reacted ❤️ to ${statusId} from ${userPart(author)}.`)
			} catch (err) {
				await StatusRecord.updateOne(
					{ sessionId: config.sessionId, statusId, author, reactionState: 'pending' },
					{ $set: { reactionState: 'uncertain' } }
				).catch(updateErr => console.error('[status] Could not record uncertain reaction:', updateErr))

				console.error('[status] Reaction outcome is uncertain:', err)
			}
		}
	} finally {
		processing.delete(lockId)
	}
}

export const processStatusMessages = async (
	client: Client,
	messages: WAMessage[]
): Promise<void> => {
	for (const msg of messages) {
		try {
			await processOneStatus(client, msg)
		} catch (err) {
			console.error('[status] Unexpected processing error:', err)
		}
	}
}
