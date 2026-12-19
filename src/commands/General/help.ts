import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { capitalize } from '../../lib/utils.js'
import { defineCommand, type Category } from '../../types.js'

const EMOJI: Record<Category, string> = {
	General: '📖',
	Group: '🎉',
	Mods: '👑',
	Media: '🎵',
	Utils: '🍀',
	Fun: '🎟',
	Weeb: '🌊',
	Education: '♨️'
}

const BANNER_PATH = fileURLToPath(new URL('../../../public/cypherx-banner.png', import.meta.url))

export default defineCommand({
	name: 'help',
	alias: ['h', 'menu'],
	desc: 'Lists all commands, or shows details of one',
	usage: '%prefix%command [command]',
	category: 'General',
	react: '✅',
	start: async (client, m, { commands, args, prefix }) => {
		if (args[0]) {
			const cmd = commands.get(args[0])
			if (!cmd || cmd.hidden) return m.reply('No command found')
			const info = [`*🍁 Command :* ${capitalize(cmd.name)}`]
			if (cmd.alias?.length) info.push(`*👾 Alias :* ${cmd.alias.join(', ')}`)
			if (cmd.cool) info.push(`*⏱️ Cooldown :* ${cmd.cool}s`)
			if (cmd.desc) info.push(`*🧾 Description :* ${cmd.desc}`)
			if (cmd.usage) info.push(`*💡 Example :* ${cmd.usage.replace(/%prefix/gi, prefix).replace(/%command/gi, cmd.name)}`)
			return m.reply(`*ℹ️ Command Info*\n\n${info.join('\n')}\n\n*©Eternity-Team*`)
		}

		let text = `*Habari!* ${m.pushName || 'there'}, I am *CYPhERX*.\n\n🧧 *Prefix :* [ ${prefix} ]\n\n📝 Here are the *Commands* :\n\n`
		for (const [category, list] of commands.byCategory()) {
			text += `*${category.toUpperCase()} ${EMOJI[category] ?? '✨'} :-*\n\`\`\`${list.map(c => c.name).join(', ')}\`\`\`\n\n`
		}
		text += `📗 Type *${prefix}help* <command> or <command> --info\n\n*©Eternity-Team*`
		try {
			const image = await readFile(BANNER_PATH)
			await m.reply({ image, caption: text })
		} catch (error) {
			console.error('[help] Could not send the CYPhERX banner:', error)
			await m.reply(text)
		}
	}
})
