import { randomUUID } from 'node:crypto'
import { AwayReply, AwaySettings } from './models.js'

export const DEFAULT_AWAY_MESSAGE = `⚡ *𝑪𝒀𝑷𝒉𝑬𝑹𝑿*

Hey there! 🌿

I'm away at the moment, but your message has reached me.

I'll get back to you when I'm around. Until then, stay awesome! ✨

— Mbui`

export const getAwaySettings = async () => {
	const doc = await AwaySettings.findById('global').lean()
	return {
		enabled: doc?.enabled ?? false,
		message: doc?.message || DEFAULT_AWAY_MESSAGE,
		sessionId: doc?.sessionId ?? ''
	}
}

export const setAwayEnabled = async (enabled: boolean) => {
	await AwaySettings.updateOne(
		{ _id: 'global' },
		{
			$set: enabled
				? { enabled: true, sessionId: randomUUID() }
				: { enabled: false },
			$setOnInsert: { message: DEFAULT_AWAY_MESSAGE }
		},
		{ upsert: true }
	)
	return getAwaySettings()
}

export const setAwayMessage = async (message: string) => {
	await AwaySettings.updateOne(
		{ _id: 'global' },
		{
			$set: { message },
			$setOnInsert: { enabled: false, sessionId: '' }
		},
		{ upsert: true }
	)
	return getAwaySettings()
}

export const resetAwayMessage = async () => setAwayMessage(DEFAULT_AWAY_MESSAGE)

export const claimAwayReply = async (senderId: string) => {
	let settings = await getAwaySettings()

	if (!settings.enabled) return { enabled: false, shouldReply: false, message: '' }

	if (!settings.sessionId) {
		settings = await setAwayEnabled(true)
	}

	try {
		await AwayReply.create({
			sessionId: settings.sessionId,
			senderId
		})
		return { enabled: true, shouldReply: true, message: settings.message }
	} catch (error) {
		if ((error as { code?: number }).code === 11000) {
			return { enabled: true, shouldReply: false, message: settings.message }
		}
		throw error
	}
}

export const releaseAwayReply = async (senderId: string) => {
	const settings = await getAwaySettings()
	if (!settings.sessionId) return
	await AwayReply.deleteOne({ sessionId: settings.sessionId, senderId })
}
