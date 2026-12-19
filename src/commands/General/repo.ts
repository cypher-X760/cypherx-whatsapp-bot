import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { fetchJson } from '../../lib/http.js'
import { defineCommand } from '../../types.js'

const BANNER_PATH = fileURLToPath(new URL('../../../public/cypherx-banner.png', import.meta.url))

export default defineCommand({
	name: 'repo',
	alias: ['cypherx', 'nezuko', 'script'],
	desc: 'Details of the bot repository',
	category: 'General',
	react: '✅',
	start: async (client, m) => {
		const repo = await fetchJson('https://api.github.com/repos/EternityBots/Nezuko')
		const image = await readFile(BANNER_PATH)
		const caption =
			`✨ _*CYPhERX*_ ✨\n\n🍀 *Project:* CYPhERX, a locally customized WhatsApp assistant.\n\n📎 *Upstream source:* ${repo.html_url}\n\n` +
			`🌠 *Upstream stars:* ${repo.stargazers_count}\n\n💕 *Upstream forks:* ${repo.forks}\n\n💁🏻‍♂️ *Tutorial:* https://www.youtube.com/watch?v=KqgyScOlvV8`
		await m.reply({ image, caption })
	}
})
