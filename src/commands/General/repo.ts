import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { defineCommand } from '../../types.js'

const BANNER_PATH = fileURLToPath(new URL('../../../public/cypherx-banner.png', import.meta.url))

export default defineCommand({
	name: 'repo',
	alias: ['cypherx', 'nezuko', 'script'],
	desc: 'Details of the bot repository',
	category: 'General',
	react: '✅',
	start: async (client, m) => {
		const image = await readFile(BANNER_PATH)
		const caption =
			`✨ _*CYPhERX*_ ✨\n\n🍀 *Project:* CYPhERX, a self-hosted WhatsApp assistant.\n\n` +
			`📦 *Private source repository:* https://github.com/cypher-X760/cypherx-whatsapp-bot\n\n` +
			`🌱 *Original upstream:* https://github.com/EternityBots/Nezuko\n\n` +
			`💁🏻‍♂️ *Tutorial:* https://www.youtube.com/watch?v=KqgyScOlvV8`
		await m.reply({ image, caption })
	}
})
