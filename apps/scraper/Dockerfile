FROM oven/bun:1-debian
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium fonts-liberation libnss3 ca-certificates \
    && rm -rf /var/lib/apt/lists/*
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
WORKDIR /app
COPY package.json bun.lock tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/scraper/package.json apps/scraper/
RUN bun install --frozen-lockfile --production
COPY packages/shared packages/shared
COPY apps/scraper apps/scraper
CMD ["bun", "apps/scraper/src/index.ts", "daemon"]
