import { config as loadEnv } from 'dotenv'

// Bun loads .env on its own; Node needs dotenv. Calling it under Bun is harmless.
loadEnv({ quiet: true })

const env = (name: string): string | undefined => {
	const value = process.env[name]?.trim()
	return value ? value : undefined
}

const int = (name: string, fallback: number): number => {
	const parsed = Number.parseInt(env(name) ?? '', 10)
	return Number.isFinite(parsed) ? parsed : fallback
}

/** Phone numbers (digits only, with country code) of the bot owners. */
const owners = (env('MODS') ?? '')
	.split(',')
	.map(n => n.replace(/[^0-9]/g, ''))
	.filter(Boolean)

export const config = {
	owners,
	mongodb: env('MONGODB'),
	prefix: env('PREFIX') ?? '.',
	// Keep the legacy default to preserve existing MongoDB session lookup on upgrades.
	sessionId: env('SESSION_ID') ?? 'NEZUKO',
	port: int('PORT', 8080),
	// Keep the web UI private by default; containers may explicitly bind their internal interface.
	host: env('HOST') ?? '127.0.0.1',
	logLevel: env('LOG_LEVEL') ?? 'silent',
	// Arbitrary in-process JavaScript execution is disabled unless explicitly enabled.
	evalEnabled: env('ENABLE_EVAL') === 'true',
	// The QR web endpoint is disabled unless a separate high-entropy token is configured.
	qrToken: env('QR_TOKEN'),
	// Bulk group messaging is disabled unless the operator explicitly opts in.
	broadcastEnabled: env('ENABLE_BROADCAST') === 'true',

	/** If set, link with an 8-digit pairing code instead of a QR code. */
	pairingNumber: env('PAIRING_NUMBER')?.replace(/[^0-9]/g, ''),

	googleApiKey: env('GOOGLE_API'),
	googleCx: env('GOOGLE_CX') ?? 'baf9bdb0c631236e5',
	weatherApiKey: env('WEATHER_API')
} as const

export type Config = typeof config
