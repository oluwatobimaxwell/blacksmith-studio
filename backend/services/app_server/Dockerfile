# An outside app's backend: Node 22 and a starter. The starter asks Studio for the installation's server code by the
# secret it was started with, fetches it from the bucket by the signed link Studio gives, and runs its entry. Nothing
# else is in the image: an app bundles its own dependencies under server/.
FROM node:22-alpine

RUN apk add --no-cache curl unzip \
    && mkdir -p /srv/app \
    && chown node:node /srv/app

COPY --chown=node:node start.mjs /opt/starter/start.mjs

USER node
WORKDIR /srv/app
# The app's own fetch goes through the egress proxy too, where this Node reads it.
ENV NODE_USE_ENV_PROXY=1 NODE_ENV=production
EXPOSE 8766
CMD ["node", "/opt/starter/start.mjs"]
