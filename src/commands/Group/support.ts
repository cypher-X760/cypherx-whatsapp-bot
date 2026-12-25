import { defineCommand } from '../../types.js'


export default defineCommand({
	name: 'support',
	alias: ['sup'],
	desc: 'Provides CYPhERX support information',
	category: 'Group',
	react: '✅',
	start: async (_client, m) => {
		await m.reply(
			'CYPhERX does not have a dedicated support group configured yet. Please contact the bot owner directly for assistance.'
		)
	}
})
