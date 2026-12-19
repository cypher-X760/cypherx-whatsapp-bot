import { connectionState, getClient } from './socket.js'
import {
	claimDailyLearningDelivery,
	claimHourlyBibleDelivery
} from '../db/learning.js'
import { LearningPreference } from '../db/models.js'
import {
	createDailyLearningMessage,
	createHourlyBibleMessage
} from '../lib/learning-content.js'

const MINUTE_MS = 60_000
let timer: ReturnType<typeof setTimeout> | undefined
let running = false

const localDate = (date: Date) =>
	`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const localTime = (date: Date) =>
	`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

const runTick = async (): Promise<void> => {
	if (running) return
	running = true
	try {
		const client = getClient()
		if (!client || connectionState.status !== 'open') return

		const now = new Date()
		const date = localDate(now)
		const time = localTime(now)
		const hourlyDue = now.getMinutes() === 0
		const dueFilters: Record<string, unknown>[] = []
		if (hourlyDue) dueFilters.push({ hourlyBible: true })
		dueFilters.push({ dailyEnabled: true, dailyTime: time })
		const subscribers = await LearningPreference.find({ $or: dueFilters }).lean()

		for (const subscriber of subscribers) {
			const recipient = subscriber._id
			if (recipient.endsWith('@g.us')) {
				console.error('[learning] Ignoring a group recipient; learning messages are private only.')
				continue
			}

			if (hourlyDue && subscriber.hourlyBible) {
				const slot = `${date}T${String(now.getHours()).padStart(2, '0')}`
				try {
					const message = await createHourlyBibleMessage(now)
					if (await claimHourlyBibleDelivery(recipient, slot)) {
						const sent = await client.sendText(recipient, message)
						if (!sent) throw new Error('WhatsApp did not confirm the hourly Bible message.')
					}
				} catch (error) {
					console.error('[learning] Hourly Bible delivery failed:', error)
				}
			}

			if (subscriber.dailyEnabled && subscriber.dailyTime === time) {
				try {
					const message = await createDailyLearningMessage(now)
					if (await claimDailyLearningDelivery(recipient, date)) {
						const sent = await client.sendText(recipient, message)
						if (!sent) throw new Error('WhatsApp did not confirm the daily learning message.')
					}
				} catch (error) {
					console.error('[learning] Daily learning delivery failed:', error)
				}
			}
		}
	} finally {
		running = false
	}
}

export const startLearningFeed = (): void => {
	if (timer) return
	const scheduleNext = () => {
		const delay = MINUTE_MS - (Date.now() % MINUTE_MS)
		timer = setTimeout(() => {
			void runTick()
				.catch(error => console.error('[learning] Scheduler tick failed:', error))
				.finally(scheduleNext)
		}, delay)
	}
	scheduleNext()
}
