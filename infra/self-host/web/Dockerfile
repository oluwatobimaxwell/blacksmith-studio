# The team app, built once for every instance and served by Caddy, which also
# takes the instance's HTTPS certificate and passes the API through to the
# backend on the same address, so the app is built without one. Context: the
# repository's `frontend/` folder.
FROM --platform=$BUILDPLATFORM node:22-alpine AS base
WORKDIR /frontend

# Only the team app and the packages it uses, so the install skips the rest.
FROM base AS prune
COPY . .
RUN npx --yes turbo@2.9.18 prune @blacksmith/team --docker

FROM base AS build
COPY --from=prune /frontend/out/json/ .
COPY --from=prune /frontend/out/yarn.lock ./yarn.lock
RUN yarn install --frozen-lockfile --network-timeout 600000
COPY --from=prune /frontend/out/full/ .
# Shared config at the root that prune leaves out.
COPY tsconfig*.json vite.*.ts ./
ENV NODE_OPTIONS=--max-old-space-size=6144
RUN yarn build:team

FROM caddy:2-alpine
COPY --from=build /frontend/apps/team/dist /srv/app
