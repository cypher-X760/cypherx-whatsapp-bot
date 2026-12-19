import { createMethaliMessage } from '../../lib/learning-content.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'methali',
	alias: ['proverb'],
	desc: 'Get a Kiswahili traditional saying and its meaning',
	usage: '%prefix%command',
	category: 'Education',
	react: '📜',
	start: async (_client, m) => m.reply(createMethaliMessage())
})
