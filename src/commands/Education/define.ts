import {
	findDictionaryWord,
	formatEnglishDefinition,
	formatSwahiliDefinition,
} from '../../lib/dictionary.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'define',
	alias: ['dictionary'],
	desc: 'Look up an English or Kiswahili word',
	usage: '%prefix%command [en|sw] <word>',
	category: 'Education',
	react: '📖',
	start: async (client, m, { text }) => {
		const match = text.match(/^(en|sw)\s+(.+)$/i)
		const matchedLanguage = match?.[1].toLowerCase()
		const language = matchedLanguage === 'en' || matchedLanguage === 'sw' ? matchedLanguage : undefined
		const word = (match?.[2] ?? text).trim()
		if (!word) return m.reply('Please give me a word. Example: .define sw amani (or .define en peace)')

		try {
			const result = await findDictionaryWord(word, language)
			if (!result) {
				const languageName = language === 'en' ? 'English' : language === 'sw' ? 'Kiswahili' : 'English or Kiswahili'
				return m.reply(`I couldn't find *${word}* in the ${languageName} dictionary.`)
			}
			return m.reply(result.language === 'sw'
				? formatSwahiliDefinition(result.entry)
				: formatEnglishDefinition(result.entry, word))
		} catch (error) {
			console.error('[define] Dictionary lookup failed:', error)
			return m.reply('The dictionary services are temporarily unavailable. Please try again shortly.')
		}
	}
})
