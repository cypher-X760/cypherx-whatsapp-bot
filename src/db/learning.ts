import { LearningPreference } from './models.js'

export interface LearningSchedule {
	_id: string
	dailyEnabled: boolean
	hourlyBible: boolean
	dailyTime: string
	lastDailyDate: string
	lastHourlySlot: string
}

export const DEFAULT_LEARNING_SCHEDULE: Omit<LearningSchedule, '_id'> = {
	dailyEnabled: false,
	hourlyBible: false,
	dailyTime: '08:00',
	lastDailyDate: '',
	lastHourlySlot: ''
}

export const getLearningSchedule = async (recipient: string): Promise<LearningSchedule> => {
	const doc = await LearningPreference.findById(recipient).lean()
	return {
		_id: recipient,
		dailyEnabled: doc?.dailyEnabled ?? DEFAULT_LEARNING_SCHEDULE.dailyEnabled,
		hourlyBible: doc?.hourlyBible ?? DEFAULT_LEARNING_SCHEDULE.hourlyBible,
		dailyTime: doc?.dailyTime ?? DEFAULT_LEARNING_SCHEDULE.dailyTime,
		lastDailyDate: doc?.lastDailyDate ?? DEFAULT_LEARNING_SCHEDULE.lastDailyDate,
		lastHourlySlot: doc?.lastHourlySlot ?? DEFAULT_LEARNING_SCHEDULE.lastHourlySlot
	}
}

export const updateLearningSchedule = async (
	recipient: string,
	changes: Partial<Omit<LearningSchedule, '_id' | 'lastDailyDate' | 'lastHourlySlot'>>
): Promise<LearningSchedule> => {
	await LearningPreference.updateOne(
		{ _id: recipient },
		{ $set: changes },
		{ upsert: true, setDefaultsOnInsert: true }
	)
	return getLearningSchedule(recipient)
}

export const claimDailyLearningDelivery = async (recipient: string, date: string): Promise<boolean> => {
	const result = await LearningPreference.updateOne(
		{ _id: recipient, dailyEnabled: true, lastDailyDate: { $ne: date } },
		{ $set: { lastDailyDate: date } }
	)
	return result.modifiedCount === 1
}

export const claimHourlyBibleDelivery = async (recipient: string, slot: string): Promise<boolean> => {
	const result = await LearningPreference.updateOne(
		{ _id: recipient, hourlyBible: true, lastHourlySlot: { $ne: slot } },
		{ $set: { lastHourlySlot: slot } }
	)
	return result.modifiedCount === 1
}
