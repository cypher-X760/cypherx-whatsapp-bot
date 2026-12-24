FROM oven/bun:1-debian

# FFmpeg is required for sticker and media conversion features.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY . .

# The bot does not need root privileges. Keep the runtime user unprivileged.
RUN groupadd --system --gid 10001 cypherx \
    && useradd --system --uid 10001 --gid cypherx --home-dir /home/cypherx --create-home --shell /usr/sbin/nologin cypherx \
    && chown -R cypherx:cypherx /app /home/cypherx

ENV NODE_ENV=production
ENV HOME=/home/cypherx
# Bind inside the container. Publish the port only on host loopback, e.g.
# docker run -p 127.0.0.1:8080:8080 --env-file .env cypherx
ENV HOST=0.0.0.0
EXPOSE 8080

USER cypherx
CMD ["bun", "run", "src/index.ts"]
