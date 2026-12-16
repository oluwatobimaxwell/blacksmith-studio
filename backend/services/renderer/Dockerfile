# The renderer: a page of jobs, such as building and drawing whiteboards, opened by a headless Chromium. Each call
# runs one job in a fresh page. The page is built from the frontend's `@blacksmith/renderer-page`; this folder is the
# server. Context: the repository's root.
FROM --platform=$BUILDPLATFORM node:22-alpine AS base
WORKDIR /frontend

# Only the page and the packages it uses, so the install skips the rest.
FROM base AS prune
COPY frontend/ .
RUN npx --yes turbo@2.9.18 prune @blacksmith/renderer-page --docker

FROM base AS page
COPY --from=prune /frontend/out/json/ .
COPY --from=prune /frontend/out/yarn.lock ./yarn.lock
RUN yarn install --frozen-lockfile --network-timeout 600000
COPY --from=prune /frontend/out/full/ .
COPY frontend/tsconfig*.json ./
# The page bundles the kit and the board; Node's default heap can be too small for the build.
ENV NODE_OPTIONS=--max-old-space-size=6144
RUN yarn workspace @blacksmith/renderer-page build

# Chromium with every library and font it needs, and Node to run the server.
FROM mcr.microsoft.com/playwright:v1.65.2-noble
WORKDIR /renderer
COPY backend/services/renderer/package.json ./
RUN npm install --no-audit --no-fund --omit=dev
COPY --from=page /frontend/packages/renderer-page/dist ./dist
COPY backend/services/renderer/server ./server
ENV PORT=8090
USER pwuser
EXPOSE 8090
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:8090/health').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "server/server.mjs"]
