import { config } from '../../config.js'
import { sleep } from '../../lib/utils.js'
import { defineCommand } from '../../types.js'

export default defineCommand({
	name: 'broadcast',
	alias: ['bc'],
	desc: 'Sends a message (optionally with a quoted image/video) to every group the bot is in',
	usage: '%prefix%command <message>',
	category: 'Mods',
	react: '✅',
	ownerOnly: true,
	start: async (client, m, { text, target, mime }) => {
		if (!config.broadcastEnabled) {
			return m.reply('Broadcast is disabled. Set ENABLE_BROADCAST=true only after reviewing the account-ban and recipient-consent risks.')
		}
		if (!text) return m.reply('❌ No message provided!')
		const groups = Object.keys(await client.groupFetchAllParticipating())
		const caption = `🔰 _*CYPhERX Broadcast*_ 🔰\n\n🍀 *Author:* ${m.pushName}\n\n💬 *Message:* ${text}`
		const media = /image|video/.test(mime) ? await target.download() : undefined

		await m.reply(`Broadcasting to ${groups.length} groups with a 5-second delay between groups. This may still trigger WhatsApp restrictions.`)
		let sent = 0
		for (const jid of groups) {
			try {
				if (media && mime.startsWith('image')) await client.sendMessage(jid, { image: media, caption })
				else if (media) await client.sendMessage(jid, { video: media, caption })
				else await client.sendMessage(jid, { text: caption })
				sent++
			} catch (err) {
				console.error('[broadcast] A group send failed:', err instanceof Error ? err.message : 'unknown error')
			}
			await sleep(5_000)
		}
		await m.reply(`Successfully broadcast to ${sent}/${groups.length} groups`)
	}
})
