import { setStatusPreference } from '../../db/preferences.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'autoview',
	desc: 'Controls automatic viewing of WhatsApp statuses',
	usage: '%prefix%command on | off',
	category: 'Mods',
	ownerOnly: true,
	react: '✅',
	start: async (client, m, { args }) => {
		const value = args[0]?.toLowerCase()
		if (value !== 'on' && value !== 'off') {
			return m.reply('Usage: *.autoview on* or *.autoview off*')
		}

		const enabled = value === 'on'
		await setStatusPreference('autoView', enabled)
		await m.reply(`Automatic status viewing is now *${enabled ? 'ON ✅' : 'OFF ❌'}*`)
	}
})
