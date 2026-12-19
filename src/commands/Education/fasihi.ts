import {
	createLiteratureMessage,
	createMethaliMessage,
	createQuoteMessage,
	createStoryMessage
} from '../../lib/learning-content.js'
import { defineCommand } from '../../types.js'

const help = [
	'*📚 Fasihi ya Kiswahili*',
	'`.fasihi` - methali na simulizi za siku',
	'`.fasihi simulizi` - hadithi ya jadi',
	'`.fasihi methali` - methali na maana yake',
	'`.fasihi hekima` - nukuu asili ya CYPhERX',
	'`.fasihi andishi` - hali ya mkusanyiko wa fasihi andishi'
].join('\n')

export default defineCommand({
	name: 'fasihi',
	alias: ['literature'],
	desc: 'Explore Kiswahili oral literature and wisdom',
	usage: '%prefix%command [simulizi|methali|hekima|andishi]',
	category: 'Education',
	react: '📚',
	start: async (_client, m, { args }) => {
		const topic = args[0]?.toLowerCase()
		if (!topic) return m.reply(createLiteratureMessage())
		if (topic === 'simulizi' || topic === 'hadithi') return m.reply(createStoryMessage())
		if (topic === 'methali') return m.reply(createMethaliMessage())
		if (topic === 'hekima' || topic === 'nukuu') return m.reply(createQuoteMessage())
		if (topic === 'andishi') {
			return m.reply('Fasihi andishi bado haijaongezwa kwenye mkusanyiko wa ndani. Kwa sasa, fasihi simulizi na methali zinapatikana kupitia .stories na .methali.')
		}
		return m.reply(help)
	}
})
