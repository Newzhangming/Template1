FROM oven/bun:1.2.10-slim AS base
WORKDIR /app

# copy the source code
COPY .env index.ts package.json bun.lock ./
COPY prisma ./prisma
COPY src ./src

# install dependencies
RUN bun install --frozen-lockfile --production
RUN bunx prisma generate
RUN rm .env bun.lock package.json && rm -rf prisma

# run the app
USER bun
EXPOSE 3000/tcp
ENTRYPOINT [ "bun", "run", "index.ts" ]
