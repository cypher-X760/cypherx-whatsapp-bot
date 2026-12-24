import { timingSafeEqual } from 'node:crypto'
import express from 'express'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import qrcode from 'qrcode'
import { config } from './config.js'
import { connectionState } from './core/socket.js'

const publicDir = join(fileURLToPath(import.meta.url), '..', '..', 'public')

/** Local landing page, optional token-protected QR endpoint, and health check. */
export const startServer = () => {
	const app = express()
	app.use(express.urlencoded({ extended: false, limit: '1kb' }))
	app.use('/', express.static(publicDir))

	app.get('/health', (_req, res) => {
		res.json({ status: connectionState.status })
	})

	app.post('/qr', async (req, res) => {
		res.setHeader('Cache-Control', 'no-store')
		res.setHeader('Content-Type', 'text/plain')
		if (!config.qrToken) return void res.status(503).send('Web QR access is disabled. Use the terminal QR or pairing code.')
		const supplied = typeof req.body?.token === 'string' ? Buffer.from(req.body.token) : Buffer.alloc(0)
		const expected = Buffer.from(config.qrToken)
		if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
			return void res.status(403).send('Invalid QR access token')
		}
		if (connectionState.status === 'open') return void res.status(409).send('Session already exists')
		if (connectionState.pairingCode) return void res.send(`Pairing code: ${connectionState.pairingCode}`)
		if (!connectionState.qr) return void res.status(503).send('QR code not ready yet, refresh in a few seconds')
		res.setHeader('Content-Type', 'image/png')
		res.send(await qrcode.toBuffer(connectionState.qr, { width: 360 }))
	})

	app.listen(config.port, config.host, () => console.log(`[server] Listening on ${config.host}:${config.port}`))
}
