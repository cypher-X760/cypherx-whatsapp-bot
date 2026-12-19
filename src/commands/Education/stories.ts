import { createStoryMessage } from '../../lib/learning-content.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'stories',
	alias: ['story', 'simulizi'],
	desc: 'Get a short Kiswahili folktale retelling',
	usage: '%prefix%command',
	category: 'Education',
	react: '📚',
	start: async (_client, m) => m.reply(createStoryMessage())
})
