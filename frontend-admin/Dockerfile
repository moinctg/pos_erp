FROM node:20-alpine

RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

WORKDIR /app

COPY pnpm-lock.yaml package.json ./
RUN pnpm install

COPY . .

EXPOSE 3000

# Default: PRODUCTION build (next build + next start). Light on CPU/RAM, no hot reload.
# For hot reload (next dev) use the "dev-hot" compose profile / make dev-hot.
CMD ["sh", "-c", "pnpm build && pnpm start"]