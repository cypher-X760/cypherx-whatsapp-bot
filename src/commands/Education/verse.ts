import { createBibleVerseMessage } from '../../lib/learning-content.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'verse',
	alias: ['aya'],
	desc: 'Fetch a Swahili Bible verse now',
	usage: '%prefix%command',
	category: 'Education',
	react: '📖',
	start: async (_client, m) => m.reply(await createBibleVerseMessage())
})
