import { areJidsSameUser, getContentType, normalizeMessageContent, type WAMessage } from 'baileys'
import { sentByBot } from './sent.js'

export const STATUS_JID = 'status@broadcast'

/**
 * Types that ride on `status@broadcast` but are not status posts:
 * reactions/add-ons, protocol events and poll updates. Processing one of these
 * as a status makes the bot react to it, which creates another event.
 */
const NON_STATUS_CONTENT_TYPES = new Set([
	'reactionMessage',
	'encReactionMessage',
	'protocolMessage',
	'pollUpdateMessage'
])

/**
 * True only for a new status post from someone else. Own statuses, our own
 * echoed events, reactions/add-ons and empty/protocol payloads are rejected.
 */
export const isProcessableStatus = (
	msg: WAMessage,
	ownIds: Array<string | null | undefined>,
	wasSentByBot: (id: string) => boolean = id => Boolean(sentByBot.get(id))
): boolean => {
	const { key } = msg
	if (!key || key.remoteJid !== STATUS_JID || key.fromMe || !key.id || !key.participant) return false
	if (wasSentByBot(key.id)) return false
	if (ownIds.some(id => id && areJidsSameUser(key.participant!, id))) return false

	const content = normalizeMessageContent(msg.message)
	if (!content) return false
	const contentType = getContentType(content)
	if (!contentType || NON_STATUS_CONTENT_TYPES.has(contentType)) return false

	return true
}
