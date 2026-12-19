import {
	getLearningSchedule,
	updateLearningSchedule
} from '../../db/learning.js'
import { createDailyLearningMessage } from '../../lib/learning-content.js'
import { defineCommand } from '../../types.js'

const help = [
	'*📚 Learning feed*',
	'`.learn daily on|off` - daily learning digest',
	'`.learn hourly on|off` - hourly Bible verse (off by default)',
	'`.learn time HH:MM` - choose the daily send time',
	'`.learn status` - view your private settings',
	'`.learn preview` - preview today\'s digest'
].join('\n')

export default defineCommand({
	name: 'learn',
	desc: 'Manage your private learning feed',
	usage: '%prefix%command daily on|off',
	category: 'Education',
	ownerOnly: true,
	react: '📚',
	start: async (_client, m, { args }) => {
		if (m.isGroup) return m.reply('Use .learn in a private chat so learning messages stay private.')
		const recipient = m.senderPn ?? m.sender
		const action = args[0]?.toLowerCase()
		const value = args[1]?.toLowerCase()

		if (action === 'daily' && (value === 'on' || value === 'off')) {
			const schedule = await updateLearningSchedule(recipient, { dailyEnabled: value === 'on' })
			return m.reply(`Daily learning feed: *${schedule.dailyEnabled ? 'ON' : 'OFF'}* (send time ${schedule.dailyTime}).`)
		}

		if (action === 'hourly' && (value === 'on' || value === 'off')) {
			const schedule = await updateLearningSchedule(recipient, { hourlyBible: value === 'on' })
			return m.reply(`Hourly Bible verses: *${schedule.hourlyBible ? 'ON' : 'OFF'}*.`)
		}

		if (action === 'time') {
			const time = args[1] ?? ''
			if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
				return m.reply('Use 24-hour time, for example: .learn time 07:30')
			}
			const schedule = await updateLearningSchedule(recipient, { dailyTime: time })
			return m.reply(`Daily learning message time set to *${schedule.dailyTime}* (your laptop's local time).`)
		}

		if (action === 'preview') return m.reply(await createDailyLearningMessage(new Date()))

		if (action === 'status') {
			const schedule = await getLearningSchedule(recipient)
			return m.reply(
				`*📚 Learning feed settings*\n\n` +
				`*Daily digest:* ${schedule.dailyEnabled ? 'ON' : 'OFF'}\n` +
				`*Hourly Bible:* ${schedule.hourlyBible ? 'ON' : 'OFF'}\n` +
				`*Daily send time:* ${schedule.dailyTime} (laptop local time)`
			)
		}

		return m.reply(help)
	}
})
