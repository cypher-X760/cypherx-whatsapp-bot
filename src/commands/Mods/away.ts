import { getAwaySettings, setAwayEnabled } from '../../db/away.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'away',
	desc: 'Enable or disable automatic away replies',
	category: 'Mods',
	ownerOnly: true,
	usage: '%prefix%command on/off',
	react: '🤖',
	start: async (_client, m, ctx) => {
		const action = ctx.args[0]?.toLowerCase()

		if (action === 'on') {
			await setAwayEnabled(true)
			return void await m.reply('🤖 Away mode is now *ON* ✅')
		}

		if (action === 'off') {
			await setAwayEnabled(false)
			return void await m.reply('🤖 Away mode is now *OFF* ❌')
		}

		const settings = await getAwaySettings()
		await m.reply(
			`*🤖 AWAY SETTINGS*\n\n` +
			`*Status:* ${settings.enabled ? 'ON ✅' : 'OFF ❌'}\n` +
			`*Message:* Use \`.awaymsg\` to view or edit it.`
		)
	}
})
