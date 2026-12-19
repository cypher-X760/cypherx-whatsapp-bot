import {
	getAwaySettings,
	resetAwayMessage,
	setAwayMessage
} from '../../db/away.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'awaymsg',
	desc: 'View or edit the automatic away reply',
	category: 'Mods',
	ownerOnly: true,
	usage: '%prefix%command [set message/reset]',
	react: '✏️',
	start: async (_client, m, ctx) => {
		const action = ctx.args[0]?.toLowerCase()

		if (action === 'set') {
			const message = ctx.text.slice(3).trim()

			if (!message) {
				return void await m.reply('Usage: `.awaymsg set Your message here`')
			}
			if (message.length > 1000) {
				return void await m.reply('The away message must be 1000 characters or fewer.')
			}

			await setAwayMessage(message)
			return void await m.reply('✅ Away reply updated successfully.')
		}

		if (action === 'reset') {
			await resetAwayMessage()
			return void await m.reply('✅ Default CYPhERX away reply restored.')
		}

		const settings = await getAwaySettings()
		await m.reply(`*🤖 CURRENT AWAY MESSAGE*\n\n${settings.message}\n\n` +
			'Edit: `.awaymsg set Your new message`\n' +
			'Restore default: `.awaymsg reset`')
	}
})
