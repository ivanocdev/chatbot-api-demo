# --- deps: install production dependencies with the lockfile -----------------
FROM node:22-alpine AS deps
WORKDIR /app
RUN apk add --no-cache python3 make g++
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# --- runtime -----------------------------------------------------------------
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
# Fonts for the PDF tickets
RUN apk add --no-cache ttf-dejavu fontconfig

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src

ARG PORT=3000
ENV PORT=$PORT
EXPOSE $PORT

# Run as the unprivileged user that ships with the image
USER node

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" || exit 1

CMD ["node", "src/app.js"]
