import { getLyrics } from '../../lib/youtube.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'lyrics',
	alias: ['ly'],
	usage: '%prefix%command <song name>',
	desc: 'Finds the lyrics of a song (from YouTube Music)',
	category: 'Media',
	react: '🎶',
	cool: 5,
	start: async (client, m, { text }) => {
		if (!text) return m.reply('❌ No query provided!')
		let result
		try {
			result = await getLyrics(text)
		} catch (error) {
			if (error instanceof TypeError && error.message === 'fetch failed') {
				console.error('[lyrics] YouTube Music request failed:', error.cause ?? error)
				return m.reply('YouTube Music could not be reached right now. Please try again later.')
			}
			throw error
		}
		if (!result) return m.reply(`Couldn't find lyrics for *${text}*`)
		const { song, lyrics, source } = result
		await m.reply(`*🎶 ${song.title}* — ${song.artists}\n\n${lyrics}${source ? `\n\n_${source}_` : ''}`)
	}
})
