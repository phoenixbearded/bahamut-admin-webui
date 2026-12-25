FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 SETTINGS_DIR=/settings PORT=8090 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
EXPOSE 8090
HEALTHCHECK --interval=30s --timeout=5s CMD nc -z 127.0.0.1 8090 || exit 1
CMD ["node", "server.js"]
