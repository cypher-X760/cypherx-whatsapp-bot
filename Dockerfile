FROM oven/bun:1-debian

# FFmpeg is required for sticker and media conversion features.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY . .

ENV NODE_ENV=production
# Bind inside the container. Publish the port only on host loopback, e.g.
# docker run -p 127.0.0.1:8080:8080 --env-file .env cypherx
ENV HOST=0.0.0.0
EXPOSE 8080
CMD ["bun", "run", "src/index.ts"]
