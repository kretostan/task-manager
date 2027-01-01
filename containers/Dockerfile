FROM node:26-slim AS deps
WORKDIR /app
RUN npm install -g corepack@0.36.0 && corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

FROM deps AS dev
WORKDIR /app
ENV NEXT_TELEMETRY_DEBUG=1
COPY . .
CMD ["pnpm", "dev"]

FROM deps AS build
WORKDIR /app
COPY . .
RUN pnpm build

FROM node:26-slim AS prod
WORKDIR /app
RUN npm uninstall -g npm
ENV NEXT_TELEMETRY_DEBUG=1
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
