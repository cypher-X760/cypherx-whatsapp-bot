import cfonts from 'cfonts'
import chalk, { Chalk } from 'chalk'
import { config } from './config.js'
import { loadCommands } from './core/commands.js'
import { startLearningFeed } from './core/learning-feed.js'
import { startSocket } from './core/socket.js'
import { connectDatabase } from './db/models.js'
import { handleParticipants } from './handlers/group-events.js'
import { createMessageHandler } from './handlers/message.js'
import { startServer } from './server.js'

const bun = (globalThis as { Bun?: { version: string } }).Bun
const runtime = bun ? `Bun ${bun.version}` : `Node ${process.version}`

const terminalColumns = process.stdout.columns
const compactTerminal = terminalColumns !== undefined && terminalColumns < 38
const font = terminalColumns === undefined || terminalColumns >= 74
	? 'block'
	: terminalColumns >= 56 ? 'simple' : 'tiny'
const renderedLogo = compactTerminal ? false : cfonts.render('CYPhERX', {
	font,
	align: 'left',
	colors: [],
	space: false,
	env: 'node'
})
const logoLines = renderedLogo
	? renderedLogo.string.split(/\r?\n/).map(line => line.trimEnd()).filter(line => line.trim().length > 0)
	: ['CYPhERX']
const footer = 'BY MBUI'
const logoWidth = Math.max(footer.length, ...logoLines.map(line => line.length))
const bannerChalk = new Chalk({
	level: process.env.NO_COLOR !== undefined || process.env.FORCE_COLOR === '0'
		? 0
		: process.stdout.isTTY ? chalk.level : 1
})
const blue = bannerChalk.blueBright
const cyan = bannerChalk.cyanBright
const top = `╭${'─'.repeat(logoWidth + 2)}╮`
const separator = `├${'─'.repeat(logoWidth + 2)}┤`
const bottom = `╰${'─'.repeat(logoWidth + 2)}╯`

console.log()
console.log(blue(top))
for (const [index, line] of logoLines.entries()) {
	const leftPadding = Math.floor((logoWidth - line.length) / 2)
	const rightPadding = logoWidth - line.length - leftPadding
	const color = index < logoLines.length / 2 ? cyan : blue
	console.log(`${blue('│')} ${' '.repeat(leftPadding)}${color.bold(line)}${' '.repeat(rightPadding)} ${blue('│')}`)
}
const footerPadding = Math.floor((logoWidth - footer.length) / 2)
console.log(blue(separator))
console.log(`${blue('│')} ${' '.repeat(footerPadding)}${blue.bold(footer)}${' '.repeat(logoWidth - footer.length - footerPadding)} ${blue('│')}`)
console.log(blue(bottom))
console.log(chalk.gray(`Running on ${runtime}`))

if (!config.mongodb) {
	console.error(chalk.red('MONGODB is not set. Add your MongoDB connection string to .env (see .env.example).'))
	process.exit(1)
}
if (!config.owners.length) {
	console.warn(chalk.yellow('MODS is empty: nobody can use owner commands. Add your number to .env.'))
}

try {
	await connectDatabase(config.mongodb)
	console.log('[db] Connected to MongoDB')
} catch (err) {
	console.error(chalk.red(`[db] Could not connect to MongoDB: ${err instanceof Error ? err.message : err}`))
	console.error(chalk.red('Check the MONGODB connection string and that your database allows connections from this server.'))
	process.exit(1)
}

const commands = await loadCommands()
console.log(`[commands] Loaded ${commands.size} commands`)

startServer()
await startSocket({
	onMessages: createMessageHandler(commands),
	onParticipants: handleParticipants
})
startLearningFeed()

process.on('unhandledRejection', err => console.error('[unhandledRejection]', err))
