import { BotPreference } from './models.js'

export interface StatusPreferences {
	autoView: boolean
	autoReact: boolean
}

// Automatic status actions are opt-in to reduce unsolicited activity and account risk.
const defaults: StatusPreferences = {
	autoView: false,
	autoReact: false
}

let cache: StatusPreferences | undefined

const snapshot = (): StatusPreferences => ({
	autoView: cache!.autoView,
	autoReact: cache!.autoReact
})

export const getStatusPreferences = async (): Promise<StatusPreferences> => {
	if (cache) return snapshot()

	const doc = await BotPreference.findById('global').lean()

	cache = {
		autoView: doc?.autoView ?? defaults.autoView,
		autoReact: doc?.autoReact ?? defaults.autoReact
	}

	return snapshot()
}

export const setStatusPreference = async (
	key: keyof StatusPreferences,
	enabled: boolean
): Promise<StatusPreferences> => {
	await BotPreference.updateOne(
		{ _id: 'global' },
		{ $set: { [key]: enabled } },
		{ upsert: true, setDefaultsOnInsert: true }
	)

	if (!cache) await getStatusPreferences()
	cache![key] = enabled

	return snapshot()
}
