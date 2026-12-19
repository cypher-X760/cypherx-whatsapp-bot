import { setStatusPreference } from '../../db/preferences.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'autoreact',
	desc: 'Controls automatic heart reactions to WhatsApp statuses',
	usage: '%prefix%command on | off',
	category: 'Mods',
	ownerOnly: true,
	react: '✅',
	start: async (client, m, { args }) => {
		const value = args[0]?.toLowerCase()
		if (value !== 'on' && value !== 'off') {
			return m.reply('Usage: *.autoreact on* or *.autoreact off*')
		}

		const enabled = value === 'on'
		await setStatusPreference('autoReact', enabled)
		await m.reply(`Automatic ❤️ reactions are now *${enabled ? 'ON ✅' : 'OFF ❌'}*`)
	}
})
