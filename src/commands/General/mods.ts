import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { config } from '../../config.js'
import { defineCommand } from '../../types.js'

const BANNER_PATH = fileURLToPath(new URL('../../../public/cypherx-banner.png', import.meta.url))

export default defineCommand({
	name: 'mods',
	alias: ['mod', 'owner'],
	desc: 'Shows the list of bot mods',
	category: 'General',
	react: '✅',
	start: async (client, m) => {
		if (!config.owners.length) return m.reply('No mods are configured for this bot.')
		const jids = config.owners.map(n => `${n}@s.whatsapp.net`)
		let caption = '*🎉 CYPhERX Mods 🎉*\n'
		for (const jid of jids) {
			caption += `\n*👑 Name:* ${await client.getName(jid)}\n*🎖️ Tag:* @${jid.split('@')[0]}\n`
		}
		try {
			const image = await readFile(BANNER_PATH)
			await m.reply({ image, caption, mentions: jids })
		} catch (error) {
			console.error('[mods] Could not send the CYPhERX banner:', error)
			await m.reply({ text: caption, mentions: jids })
		}
	}
})
