import { describe, expect, test } from 'bun:test'
import type { WAMessage } from 'baileys'
import { isProcessableStatus, STATUS_JID } from '../src/core/status-filter.ts'

const OWN = ['254791637772:38@s.whatsapp.net', '190611269374042@lid']
const OTHER = '5927642124408@lid'

const status = (message: WAMessage['message'], key: Partial<WAMessage['key']> = {}): WAMessage =>
	({
		key: {
			remoteJid: STATUS_JID,
			fromMe: false,
			id: '3EB0TEST',
			participant: OTHER,
			...key
		},
		message,
		messageTimestamp: Math.floor(Date.now() / 1000)
	}) as WAMessage

describe('status message filter', () => {
	test('accepts a normal status post', () => {
		expect(isProcessableStatus(status({ conversation: 'hello' }), OWN, () => false)).toBe(true)
		expect(isProcessableStatus(status({ imageMessage: { caption: 'pic' } }), OWN, () => false)).toBe(true)
		expect(isProcessableStatus(status({ ephemeralMessage: { message: { conversation: 'hi' } } }), OWN, () => false)).toBe(true)
	})

	test('rejects status reactions and protocol events', () => {
		const reaction = {
			reactionMessage: { text: '❤️', key: { remoteJid: STATUS_JID, id: '3EB0TEST', participant: OTHER } }
		}
		expect(isProcessableStatus(status(reaction), OWN, () => false)).toBe(false)
		expect(isProcessableStatus(status({ encReactionMessage: {} }), OWN, () => false)).toBe(false)
		expect(isProcessableStatus(status({ protocolMessage: { type: 0 } }), OWN, () => false)).toBe(false)
	})

	test('rejects own statuses even when fromMe is false (LID addressing)', () => {
		expect(isProcessableStatus(status({ conversation: 'mine' }, { participant: OWN[1]! }), OWN, () => false)).toBe(false)
		expect(isProcessableStatus(status({ conversation: 'mine' }, { participant: OWN[0]! }), OWN, () => false)).toBe(false)
		expect(isProcessableStatus(status({ conversation: 'mine' }, { participant: '254791637772@s.whatsapp.net' }), OWN, () => false)).toBe(false)
	})

	test('rejects messages the bot sent itself', () => {
		expect(isProcessableStatus(status({ conversation: 'echo' }), OWN, id => id === '3EB0TEST')).toBe(false)
	})

	test('rejects non-status, fromMe, empty and contentless payloads', () => {
		expect(isProcessableStatus(status({ conversation: 'group' }, { remoteJid: '123@g.us' }), OWN, () => false)).toBe(false)
		expect(isProcessableStatus(status({ conversation: 'mine' }, { fromMe: true }), OWN, () => false)).toBe(false)
		expect(isProcessableStatus(status({ conversation: 'no author' }, { participant: undefined }), OWN, () => false)).toBe(false)
		expect(isProcessableStatus(status({ conversation: 'no id' }, { id: undefined }), OWN, () => false)).toBe(false)
		expect(isProcessableStatus(status(undefined), OWN, () => false)).toBe(false)
		expect(isProcessableStatus(status({ messageContextInfo: {} }), OWN, () => false)).toBe(false)
	})
})
