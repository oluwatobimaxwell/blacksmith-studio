# The Claude Code sidecar. Runs the agent over a checkout, and runs
# `blacksmith init` to write a guided build's first commit: it holds
# the API credential and the Node CLI, and it can reach neither GitHub
# nor our database, so the container that writes files is never the
# one that could push them anywhere.
# Studio's apps packages and UI kit, installed from the frontend's lockfile, for building Studio apps in a chat's
# sandbox. The app being built sits in `app/` inside the kit, so its packages resolve from the kit's `node_modules`
# and nothing unpublished comes from npm. Built as the renderer's page is, from the `frontend` build context.
FROM node:22-slim AS apps-kit-prune
WORKDIR /frontend
COPY --from=frontend . .
RUN npx --yes turbo@2.9.18 prune @blacksmith/apps-cli @blacksmith/apps-react --docker

FROM node:22-slim AS apps-kit
WORKDIR /opt/blacksmith-apps
COPY --from=apps-kit-prune /frontend/out/json/ .
COPY --from=apps-kit-prune /frontend/out/yarn.lock ./yarn.lock
RUN yarn install --frozen-lockfile --network-timeout 600000 && yarn cache clean
COPY --from=apps-kit-prune /frontend/out/full/ .
COPY --from=frontend tsconfig.base.json ./
RUN yarn workspace @blacksmith/apps-cli build \
    && chmod +x packages/apps-cli/dist/cli.js \
    && find packages -path '*/__tests__' -prune -exec rm -rf {} +
# Apps never need the test tools, nor the editors and viewers the kit keeps out of what apps import (Monaco,
# BlockNote, the office and chart renderers). Then a new app must still bundle and typecheck here, so a removal
# that an app does need fails this build.
RUN cd node_modules \
    && rm -rf vitest @vitest jsdom @testing-library prettier turbo turbo-* \
        monaco-editor @monaco-editor @blocknote @tiptap tiptap-markdown prosemirror-* @aiden0z echarts zrender \
        docx-preview xlsx apexcharts react-apexcharts \
    && cd .. && mkdir smoke && cd smoke \
    && node ../packages/apps-cli/dist/cli.js init . --id smoke.check --name Smoke > /dev/null \
    && node ../packages/apps-cli/dist/cli.js bundle . --out /tmp/smoke.zip > /dev/null \
    && ../node_modules/.bin/tsc --noEmit -p . \
    && cd .. && rm -rf smoke /tmp/smoke.zip

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    HOME=/tmp \
    # Global installs below run as root, so npm's default cache under
    # $HOME ends up root-owned and every later `npm install` as `app`
    # dies on it — which is how a scaffold failed after the CLI had
    # already written half a project. Somewhere `app` owns instead.
    npm_config_cache=/srv/.npm \
    # Toolchains (Java, Gradle, Maven, Go, other Node and Python
    # versions) come from mise, at the versions a repository pins, or
    # Java 21 where a Java project pins none. A sandbox keeps what it
    # installs, and Gradle's dependencies, on its own volume, and finds
    # the server's shared toolchains first (the launcher sets
    # MISE_SHARED_INSTALL_DIRS). The shared sidecar overrides both
    # homes to a volume of its own, under /srv/tools. Downloads are
    # cached in the container's layer, so they are kept for no longer
    # than one run.
    MISE_DATA_DIR=/workspace/.mise \
    MISE_CACHE_DIR=/tmp/cache/mise \
    MISE_TRUSTED_CONFIG_PATHS=/workspace \
    MISE_YES=1 \
    GRADLE_USER_HOME=/workspace/.gradle \
    PATH=/workspace/.mise/shims:/srv/tools/mise/shims:$PATH \
    CLAUDE_CODE_PORT=8766

WORKDIR /srv

# The user every run is, and the folders it writes, before anything is
# installed: files land owned by `app`, so no `chown -R` afterwards
# stores them all a second time. `/workspace/scaffold` and
# `/workspace/.worktrees` exist in the image so the named volumes mounted
# over them inherit this ownership when Docker first initialises them, and
# so do `/srv/tools` (the shared sidecar's toolchains) and `/opt/toolchains`
# (a sandbox's read-only shared ones).
# Without the directory here the volume is created root-owned and `app`
# cannot write the thing it is mounted for — which reads, from inside the
# container, as a read-write mount that refuses every write.
RUN useradd --no-create-home --shell /usr/sbin/nologin app \
    && mkdir -p /workspace/scaffold /workspace/.worktrees /srv/.npm /srv/tools /opt/toolchains \
    && chown app:app /srv /srv/.npm /srv/tools /opt/toolchains /workspace /workspace/scaffold /workspace/.worktrees

# `git` because the agent reads history to review a change. Node for
# `blacksmith init` and the repositories' own tooling. PostgreSQL and
# yarn because a sandboxed agent runs the repository's tests, and most
# of them want one or the other. No default cluster: `start-postgres`
# makes its own under /tmp. The TypeScript and Python language servers
# are what the plugin's `.lsp.json` starts for the agent's `LSP` tool, only
# once it touches a file of theirs. `curl`
# stays after installing Node, so a sandboxed agent can ask its own dev
# server whether it came up; the command guard still refuses it any
# other address. No JDK: Java comes from mise, below.
RUN mkdir -p /etc/postgresql-common \
    && echo 'create_main_cluster = false' > /etc/postgresql-common/createcluster.conf \
    && apt-get update \
    && apt-get install -y --no-install-recommends git curl ca-certificates postgresql \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && npm install -g --cache /tmp/npm-root blacksmith-cli@0.1.24 \
        typescript-language-server@6.1.0 typescript@5.9.3 pyright@1.1.414 \
    && rm -rf /tmp/npm-root \
    && corepack enable \
    && apt-get autoremove -y \
    && rm -rf /var/lib/apt/lists/*

# The GitHub CLI, so a chat session can open and read pull requests as the
# developer. Signed in with their own token through `bin/gh`, fetched on
# every run and never stored, and it reaches only api.github.com, through
# the egress proxy.
RUN curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
        -o /usr/share/keyrings/githubcli-archive-keyring.gpg \
    && echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
        > /etc/apt/sources.list.d/github-cli.list \
    && apt-get update \
    && apt-get install -y --no-install-recommends gh \
    && rm -rf /var/lib/apt/lists/*

# mise, pinned; its installer checks the release's checksum. The settings
# every run reads are in mise.toml.
ARG MISE_VERSION=v2026.12.2
RUN curl -fsSL https://mise.run | MISE_VERSION=$MISE_VERSION MISE_INSTALL_PATH=/usr/local/bin/mise sh \
    && mise --version

COPY requirements.txt ./
RUN pip install -r requirements.txt

# Claude Code itself comes with the Agent SDK, which runs its own copy.
# `claude` on the PATH is that same copy, not a second install.
RUN ln -s "$(python -c 'import claude_agent_sdk, os; print(os.path.dirname(claude_agent_sdk.__file__))')/_bundled/claude" /usr/local/bin/claude \
    && claude --version \
    # HOME is /tmp, so every step above that ran as root left its caches and
    # state there, owned by root: `app` could not write mise's, or Node's.
    && find /tmp -mindepth 1 -delete

# Last of the root steps, so a change to mise's settings rebuilds only this.
COPY mise.toml /etc/mise/config.toml

# After the rest, so a change to the apps packages rebuilds only this.
COPY --from=apps-kit /opt/blacksmith-apps /opt/blacksmith-apps
RUN ln -s /opt/blacksmith-apps/packages/apps-cli/dist/cli.js /usr/local/bin/blacksmith-apps \
    && install -d -o app -g app /opt/blacksmith-apps/app

USER app

# At its path in `backend/`, which its imports name.
COPY --chown=app:app server/ ./services/claude_code/server/
COPY --chown=app:app plugin/ ./services/claude_code/plugin/
COPY bin/start-postgres /usr/local/bin/start-postgres
COPY bin/java-proxy /usr/local/bin/java-proxy
# Ahead of /usr/bin/gh on the PATH: signs `gh` in with a token it asks the
# backend for on every run, renewed and retried when GitHub refuses it.
COPY bin/gh /usr/local/bin/gh

EXPOSE 8766

ENTRYPOINT ["java-proxy"]
CMD ["python", "-m", "services.claude_code.server"]
