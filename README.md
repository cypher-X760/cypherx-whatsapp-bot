<div align="center">

# CYPhERX

**A self-hosted, multi-device WhatsApp automation bot**

Built with TypeScript, Bun, Baileys and MongoDB.

![Bun](https://img.shields.io/badge/Bun-1.2%2B-000000?logo=bun)
![Node](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript)
![License](https://img.shields.io/badge/License-AGPL--3.0-blue)

</div>

---

## About

CYPhERX is a self-hosted WhatsApp bot built on the unofficial WhatsApp Web protocol implementation [Baileys](https://github.com/WhiskeySockets/Baileys). It provides command-based utilities, group administration helpers, media tools, and optional learning/status features.

The project is designed to run locally on your own computer. The code can also be adapted for another host, but network exposure and operational security remain the operator's responsibility.

> **This is not an official WhatsApp product and is not affiliated with WhatsApp or Meta.**

## Features

- Multi-device WhatsApp linking using QR or an optional pairing code.
- MongoDB-backed WhatsApp authentication state and bot data.
- Owner-only moderation and administration commands.
- Group utilities, anti-link controls, welcome/goodbye events and XP.
- Media and sticker utilities, including FFmpeg-based processing.
- Optional status automation (disabled by default for new installations).
- Optional private learning feed.
- Bun-first TypeScript runtime, with a Node.js build path.
- Local web status and optional token-protected QR endpoint.

The available commands are loaded from `src/commands/`. Use `.help` in WhatsApp to see the commands available in your current version.

## Requirements

- [Bun](https://bun.sh/) 1.2 or newer (recommended), or Node.js 20 or newer for the compiled runtime.
- [MongoDB](https://www.mongodb.com/) connection string. A local MongoDB server or hosted instance can be used.
- [FFmpeg](https://ffmpeg.org/) for media operations that require it.
- A WhatsApp account/device to link.

Some optional commands require internet access or third-party API keys. The bot does not require a hosted CYPhERX service.

## Local installation (Ubuntu/Linux)

```bash
git clone https://github.com/cypher-X760/cypherx-whatsapp-bot.git
cd cypherx-whatsapp-bot
bun install
cp .env.example .env
```

Edit `.env` and set at least:

- `MONGODB`: your MongoDB connection URI.
- `MODS`: owner phone numbers, including country code, digits only and comma-separated.

Start the bot:

```bash
bun start
```

The first link QR is printed in the terminal. Open WhatsApp → **Linked devices** → **Link a device** and scan it. The web QR endpoint is disabled by default. To enable it, generate a separate token with `openssl rand -hex 32`, set `QR_TOKEN` in `.env`, and open `http://127.0.0.1:8080`. Enter that token in the local panel. Do not expose this endpoint to the public internet.

To use an 8-digit pairing code instead, set `PAIRING_NUMBER` to the WhatsApp number being linked (digits only, with country code) before starting.

### Node.js runtime

```bash
npm install
npm run build
npm run start:node
```

### Useful commands

| Command | Purpose |
| --- | --- |
| `bun start` | Start the bot |
| `bun run dev` | Restart on source changes |
| `bun run typecheck` | Type-check TypeScript |
| `bun test` | Run tests |
| `bun run reset-session` | Clear saved WhatsApp session (requires relinking) |
| `npm run build` | Compile for Node.js |
| `npm run start:node` | Run compiled application |

## Configuration

Copy `.env.example` to `.env`. Never commit real credentials.

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB` | Yes | MongoDB connection URI |
| `MODS` | Yes | Comma-separated owner phone numbers with country codes |
| `PREFIX` | No | Command prefix; defaults to `.` |
| `SESSION_ID` | No | MongoDB session namespace; defaults to `CYPHERX` for new installs. Keep your existing value when upgrading. |
| `PAIRING_NUMBER` | No | Number to link using an 8-digit pairing code |
| `PORT` | No | Local web server port; defaults to `8080` |
| `HOST` | No | Web bind address; defaults to `127.0.0.1`. Only change deliberately. |
| `QR_TOKEN` | No | Separate high-entropy token; enables web QR access when set |
| `GOOGLE_API`, `GOOGLE_CX` | No | Google Custom Search credentials for the Google command |
| `WEATHER_API` | No | WeatherAPI key for the weather command |
| `LOG_LEVEL` | No | Baileys log verbosity; defaults to `silent` |
| `ENABLE_EVAL` | No | Set to `true` only to explicitly enable unrestricted in-process JavaScript execution |
| `ENABLE_BROADCAST` | No | Set to `true` only to explicitly enable all-groups messaging |

### Security notes

- The web server binds to loopback (`127.0.0.1`) by default. Do not expose the QR endpoint to the public internet. Changing `HOST` to `0.0.0.0` makes it reachable on network interfaces; only do this behind a properly secured private network or reverse proxy.
- The web QR endpoint is disabled unless a separate `QR_TOKEN` is configured. This token is distinct from `SESSION_ID`; generate a long random value and keep it private.
- The `.eval` command is disabled unless `ENABLE_EVAL=true`. Enabling it allows arbitrary JavaScript to execute inside the bot process with the bot's operating-system permissions and access to its environment, files and database. Leave it disabled.
- The `.broadcast` command is disabled unless `ENABLE_BROADCAST=true`. When enabled, it sends to every group the bot belongs to. A five-second delay does not make bulk messaging safe or prevent account restrictions. Only use it for expected, consent-based messages.
- Protect `.env`, MongoDB credentials and WhatsApp session data. Do not share logs or database backups without checking for personal data and credentials.
- Run only one active bot instance per `SESSION_ID`. Multiple instances can replace each other's WhatsApp connection.

## WhatsApp account safety

**Your WhatsApp account can be restricted or banned. There is no setting or configuration that makes an unofficial client ban-proof.**

To reduce avoidable risk:

- Use the bot only for legitimate, consent-based interactions.
- Do not spam, bulk-message strangers, scrape contacts, or add people to groups without permission.
- Avoid repeated unsolicited outreach and automated engagement that recipients did not request.
- Keep automated status actions disabled unless you have a clear reason to enable them.
- Stop automation if WhatsApp displays warnings, temporary restrictions or unusual account behaviour.
- Consider using a separate number that you can afford to lose; do not use a critical personal or business number for experiments.

The operator is responsible for compliance with WhatsApp's terms and applicable laws.

## Data, privacy and operations

The bot stores WhatsApp authentication state and application data in MongoDB. This may include message-related metadata, user identifiers, group settings, preferences and learning-feed state depending on enabled features.

- Secure MongoDB with authentication and network restrictions.
- Back up the database before upgrades or session resets.
- Keep backups private; they may contain credentials or personal information.
- Use `bun run reset-session` only when you intend to unlink and relink the WhatsApp account.
- Review the source code and configuration before running the bot on a machine or account you care about.

## Releases

CYPhERX uses Semantic Versioning (`MAJOR.MINOR.PATCH`). Release versions are recorded in `package.json` and use matching Git tags in the form `vX.Y.Z`.

Releases are reviewed and published manually; passing CI does not publish or deploy a release automatically. Docker is the primary deployment format.

Before publishing, review the changes in `CHANGELOG.md` and complete the checklist in [RELEASING.md](RELEASING.md). Do not treat an untagged development build as a stable release.

## Docker (optional)

Build the image:

```bash
docker build -t cypherx .
```

For a local-only deployment, publish the container port on host loopback:

```bash
docker run --rm --env-file .env -e HOST=0.0.0.0 -p 127.0.0.1:8080:8080 cypherx
```

The explicit `-e HOST=0.0.0.0` is important because a `HOST=127.0.0.1` value in your local `.env` would otherwise override the container default. The container runs as an unprivileged `cypherx` user; the host-side port mapping above keeps the web interface accessible only from the host machine. Persist MongoDB separately and keep the `.env` file private.

## Development

```bash
bun install
bun run typecheck
bun test
bun start
```

The project uses Bun's test runner. Please run type-checking and tests after changing command handlers, socket lifecycle, persistence or configuration.

## Project structure

```
src/
  config.ts       Environment configuration
  core/           WhatsApp socket, auth state, identity and status processing
  handlers/       Incoming message and group event handling
  commands/       Command modules by category
  db/             MongoDB models and preferences
  lib/             HTTP, media, sticker and utility helpers
  server.ts       Local status and QR web server
  index.ts        Application entry point
tests/            Automated tests
content/          Bundled learning content and attribution
```

## Licensing and attribution

CYPhERX is distributed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See the repository's [LICENSE](LICENSE) file for the complete licence text.

This repository is derived from the Nezuko project by its original authors and contributors. CYPhERX branding and maintenance do not transfer ownership of upstream contributions. Original notices, copyright statements and third-party asset licences must remain intact. See [content/ATTRIBUTION.txt](content/ATTRIBUTION.txt) for bundled content attributions.

## Contributing and security

Before opening a pull request, run the type-check and test commands above. Do not submit credentials, WhatsApp session data, private chat content or personal phone numbers.

For security-sensitive reports, contact the repository maintainer privately rather than publishing working exploit details in a public issue.

---

**CYPhERX — self-hosted, operator-controlled, privacy-conscious by design.**
