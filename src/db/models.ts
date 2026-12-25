import mongoose, { Schema, model } from 'mongoose'

/** Known display names of users (from push names / contacts). */
const userSchema = new Schema({
	id: { type: String, required: true, unique: true },
	name: { type: String }
})
export const User = model('User', userSchema)

/**
 * XP levels. Same collection and fields the old `discord-xp` package used,
 * so existing XP carries over after upgrading.
 */
const levelSchema = new Schema({
	userID: { type: String, required: true },
	guildID: { type: String, required: true },
	xp: { type: Number, default: 0 },
	level: { type: Number, default: 0 },
	lastUpdated: { type: Date, default: () => new Date() }
})
levelSchema.index({ userID: 1, guildID: 1 }, { unique: true })
export const Level = model('Levels', levelSchema)

/** Simple list storage that replaces quick.db (antilink/nsfw/events groups, banned users). */
const settingSchema = new Schema({
	_id: { type: String, required: true },
	values: { type: [String], default: [] }
})
export const Setting = model('Setting', settingSchema)

/** The session collection used by the old v6 auth store, read once for migration. */
const legacySessionSchema = new Schema({
	sessionId: { type: String, required: true, unique: true },
	session: String
})
export const LegacySession = model('sessionschemas', legacySessionSchema)

export const connectDatabase = async (uri: string) => {
	mongoose.set('strictQuery', true)
	await mongoose.connect(uri, { serverSelectionTimeoutMS: 15_000 })
	return mongoose.connection
}

/** Global preferences for live status features. */
const botPreferenceSchema = new Schema({
	_id: { type: String, required: true },
	autoView: { type: Boolean, default: false },
	autoReact: { type: Boolean, default: false }
})

export const BotPreference = model('BotPreference', botPreferenceSchema)

/** Persistent global away-mode configuration. */
const awaySettingsSchema = new Schema({
	_id: { type: String, required: true },
	enabled: { type: Boolean, default: false },
	message: { type: String, default: '' },
	sessionId: { type: String }
})
export const AwaySettings = model('AwaySettings', awaySettingsSchema)

/** Ensures one automatic reply per contact during each away session. */
const awayReplySchema = new Schema({
	sessionId: { type: String, required: true },
	senderId: { type: String, required: true },
	createdAt: { type: Date, default: () => new Date() }
})
awayReplySchema.index({ sessionId: 1, senderId: 1 }, { unique: true })
awayReplySchema.index({ createdAt: 1 }, { expireAfterSeconds: 2592000 })
export const AwayReply = model('AwayReply', awayReplySchema)

/** Prevents duplicate processing of live statuses. */
const statusRecordSchema = new Schema({
	sessionId: { type: String, required: true },
	statusId: { type: String, required: true },
	author: { type: String, required: true },
	timestamp: { type: Date, required: true },
	expiresAt: { type: Date, required: true },
	viewState: {
		type: String,
		enum: ['pending', 'done', 'skipped'],
		default: 'pending'
	},
	reactionState: {
		type: String,
		enum: ['pending', 'done', 'skipped', 'uncertain'],
		default: 'pending'
	}
}, { timestamps: true })

statusRecordSchema.index(
	{ sessionId: 1, statusId: 1, author: 1 },
	{ unique: true }
)
statusRecordSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const StatusRecord = model('StatusRecord', statusRecordSchema)

/** Private, opt-in content feed preferences for each owner/contact. */
const learningPreferenceSchema = new Schema({
	_id: { type: String, required: true },
	dailyEnabled: { type: Boolean, default: false },
	hourlyBible: { type: Boolean, default: false },
	dailyTime: { type: String, default: '08:00' },
	lastDailyDate: { type: String, default: '' },
	lastHourlySlot: { type: String, default: '' }
})

export const LearningPreference = model('LearningPreference', learningPreferenceSchema)
