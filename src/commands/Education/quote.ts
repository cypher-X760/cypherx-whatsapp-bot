import { createQuoteMessage } from '../../lib/learning-content.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'quote',
	alias: ['nukuu', 'wisdom'],
	desc: 'Get an original CYPhERX wisdom quote',
	usage: '%prefix%command',
	category: 'Education',
	react: '✨',
	start: async (_client, m) => m.reply(createQuoteMessage())
})
