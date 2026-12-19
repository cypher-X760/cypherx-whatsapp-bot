import { getStatusPreferences } from '../../db/preferences.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'statussettings',
	desc: 'Shows automatic status feature settings',
	category: 'Mods',
	ownerOnly: true,
	react: '📋',
	start: async (client, m) => {
		const preferences = await getStatusPreferences()

		await m.reply(
			`*📋 STATUS SETTINGS*\n\n` +
			`*Auto-view:* ${preferences.autoView ? 'ON ✅' : 'OFF ❌'}\n` +
			`*Auto-react ❤️:* ${preferences.autoReact ? 'ON ✅' : 'OFF ❌'}`
		)
	}
})
