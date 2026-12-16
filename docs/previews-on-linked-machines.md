# Deploying a project to a workspace's own server with Docker Compose

**Status:** steps 1–3 built (the runner deploys; router and addresses; staging from the app), checked locally; steps 4–6 not built · **Builds on:** [linked machines](preview-branch-environments.md#machines)

The **runner** is the program the install command puts on a linked server (`services/machine_agent`; the code calls
it the agent, and it is not an AI agent).

These are projects we did not generate, so their owners decide how they run. The first way we support is Docker
Compose: the repository's own Compose file, run by the runner on a server the workspace linked. Docker Stack (Swarm)
comes next; blueprint projects keep running on our preview servers as today.

## Decisions

- **Three kinds of environment:**
  - **Production**, at most one per project, on its production branch. It deploys from the Deploy button only
    unless its settings say merges deploy it too, and only the project's owners and admins may deploy it.
  - **Staging**, one per project, on its deploy branch (the repository's default unless changed). It deploys from
    the Deploy button and on every merge into that branch.
  - **Feature environments**, any number up to a limit, each on a branch someone picks when creating it. Each
    deploys from its button and on pushes to its branch, and is taken down when the branch is merged or deleted.
- **Settings, per project, shared by its environments.** Owners and admins set the server (one of the workspace's
  linked machines; production may pick a different one), the Compose file's path (`compose.yml` unless changed), and the service that receives web
  traffic and its port. Only Compose for now; the method is stored so Stack can join it.
- **Variables, managed in the app as previews' are today.** Added one at a time or pasted as a `.env`, a secret
  never shown again once saved, kept sealed. Two levels:
  - **Shared variables**, set once on the project, reach every environment.
  - **Each environment's own variables.** One with the same key as a shared one wins in that environment.
  A change applies on the next deploy: the environment shows that its variables changed since it last deployed,
  with Redeploy beside it.
- **Merges and pushes deploy; one at a time per environment.** They reach us as GitHub's push (the
  `push_received` signal). A push while that environment deploys waits, and only the newest waiting one runs.
- **Code, without credentials on the server.** For each deploy the backend asks GitHub for a short-lived archive link
  of the commit (`PreviewSource.link`, as previews do) and sends it to the runner. Nothing on the server can reach the
  repository afterwards.
- **Run by the runner, over its connection.** The backend sends a deploy over the runner's websocket; the runner
  downloads and unpacks the commit into a folder per environment, writes the environment's variables (shared, then
  its own) to the `.env` beside the Compose file, readable by root only, where Compose reads it, adds an
  override file joining the web service to the router, and runs
  `docker compose -p <environment> -f <their file> -f <override> up -d --build --remove-orphans`. It streams the
  output back as the deploy's log and says whether it succeeded. Each environment is its own Compose project, so
  environments never clash and the Containers tab already groups them. The `.env` is deleted once `up` is done;
  secret values are masked in the log.
- **One router per server.** The runner keeps a Traefik container on the server, on ports 80 and 443, the first time
  something deploys there. The override labels the web service with its address; Traefik gets each address its
  certificate from Let's Encrypt by HTTP-01. This is why the server needs 80 and 443 open, which its checklist shows.
- **Addresses under our domain.** A server that deploys gets its own name, `<server>.<PREVIEW_DOMAIN>`, with one
  wildcard record on Cloudflare, `*.<server>` → its public address, kept to the address it connects from. Production
  lives at `<project>-prod.<server>.<PREVIEW_DOMAIN>` until its own domain is supported, staging at `<project>.<server>.<PREVIEW_DOMAIN>`, a feature environment at `<branch>-<project>.<server>.<PREVIEW_DOMAIN>`.
- **A deploy is a record.** Each deploy keeps its commit, who or what started it (button or merge), its state
  (waiting, running, live, failed), its log and its times, so the project shows its history and why one failed.
- **Their server, their limits.** Resource limits, health checks and restarts are whatever their Compose file says.

- **Both apps, shared code.** The Machines page (workspace settings) and the Environments section (project
  settings) live in `packages/common` (`machines`, `environments`) and both apps mount them. They will differ: in the
  team app a project has several environments (staging, production, feature environments), with a switcher; the user
  app keeps one, staging.

## Not now

Sleeping idle environments, zero-downtime switching between releases, a project's own domain (production needs
it soon after),
Docker Stack, and rolling back to an earlier deploy (a later step: deploy that commit again).

## Steps

1. **The runner deploys.** A deploy message over the websocket: download, env file, override, `docker compose up`,
   log streamed back, result. Checked on a linked server with a sample Compose project.
2. **Router and addresses.** Traefik on the server, the server's name and its Cloudflare record, a certificate per
   address. Checked by opening a deployed project at its address over HTTPS.
3. **Staging from the app.** The project's deploy settings, shared and staging variables, the Deploy button, the
   deploy record and its log. Checked end to end from the app.
4. **Deploy on merge.** The deploy branch's pushes deploy staging, newest waiting wins.
5. **Production.** Its branch, its server, owners-and-admins-only deploys, deploy on merge when chosen.
6. **Feature environments.** Creating one on a branch, its own variables, deploys on its pushes, taken down when
   the branch is merged or deleted.

## Built

**Step 1.** `apps/deployments`: a `Deployment` (machine, Compose project name, commit, state, log, error) and
`ComposeDeploys.start`, which refuses an offline server or a bad name or path and sends the deploy down the runner's
websocket (`machine.deploy` → `{'type': 'deploy', …}`). The runner (`services/machine_agent/agent/deploys.py`,
`compose_deploy.py`) downloads the tarball, unpacks it under `$BLACKSMITH_HOME/deploys/<name>/source` (the same path on
the server and in its container, `/var/lib/blacksmith-experience` unless set), writes the `.env`, runs
`docker compose --progress plain -p <name> -f <file> up -d --build --remove-orphans`, streams the log in batches with
secret values masked (`deploy_log`), and says how it ended (`deploy_done`). What it says waits in an outbox across
reconnects; a running deploy's instructions are kept sealed and sent again when the runner connects, and it runs each
deploy id once. The runner image carries Docker's CLI with the Compose and Buildx plugins. Not yet: a deploy whose
server never comes back stays running; step 3 needs a sweep for that. The source folder is replaced on every deploy,
so data a project keeps must be in named volumes, not bind mounts inside the repository.

**Step 2.** `ComposeDeploys.start(..., web=WebEntry(service, port, label))` serves that service at
`<label>.<subdomain>.<MACHINE_DOMAIN>` (`Deployment.host`). A machine's `subdomain` (`staging-box-3f9a`) is made from
its name at its first deploy and kept through renames; `MachineDns` keeps a Cloudflare A record `*.<subdomain>` on
the address its runner connects from (public addresses only), made then, moved when the runner comes back from
elsewhere, deleted when the machine is removed (`machines.point_dns`, `machines.forget_dns`). The runner starts
`blacksmith-router` (Traefik v3.6, ports 80/443, or `BLACKSMITH_HTTP_PORT`/`BLACKSMITH_HTTPS_PORT`) on the network
`blacksmith-edge` at the first routed deploy, checks the service is in the Compose file (`config --services`), and lays
`blacksmith.override.yml` over it: the service joins the network, labelled with its Host rule, port and the
`letsencrypt` resolver (HTTP-01; HTTP redirects to HTTPS). `DeployRules` owns the address rules for both sides.

Settings: `MACHINE_DOMAIN` (the preview domain unless set), and `MACHINE_DNS_TOKEN` + `MACHINE_DNS_ZONE_ID`, a
Cloudflare token with "Edit zone DNS" on that zone alone. Without the token no record is made. Locally
`MACHINE_DOMAIN=localhost` and the router on 8180/8543; Let's Encrypt refuses `.localhost`, so Traefik serves its
own certificate there. Not yet checked on a public server: a real certificate and the Cloudflare record.

**Step 3.** Project settings → Environments (user app): Overview, Deployments (each deploy with its log, followed
while it runs), Variables and Settings, the last two for managers. `DeploySetup` (one per project: server, Compose file,
web service and port) and `Environment` (kind, branch, `label`: the address part and Compose project name, the
project's name cut on a word plus four characters of its id). Staging is made the first time the environments are
listed. Variables are the preview's `PreviewVariable` with target `compose`: no environment means shared, one means
that environment's own, which wins; the preview's own lists and API keep to `backend` and `frontend`. Changing or
removing one goes through the preview's endpoints; listing, adding and importing through `/api/deployments/`.
`EnvironmentDeploys` deploys the branch's newest commit (the default branch while `branch` is empty) with the merged
variables, refusing while one runs; a deploy keeps its variables' fingerprint, so the Variables tab asks for a
redeploy after a change. `deployments.sweep` fails a deploy silent for 45 minutes or whose server was removed. Both
apps mount it from `packages/common/src/environments` (`EnvironmentsRoute` with `ENVIRONMENT_ROUTES` as children; links
are built from the section's own address, so it needs no app paths). The variable dialogs and rows
(`common/variables`), log viewer (`common/log-viewer`) and deploy row (`common/deploy-row`) are shared with the user
app's Preview section; tabs are the common `RouteTabs`.

**Keeping runners current.** The agent reports its `VERSION`; the backend compares it with its own copy of the agent
(`AgentVersion`). An older one is flagged on the Machines page ("Needs updating", with an update command,
`install.sh … -- update`, which keeps the saved secret so the server reconnects as itself), and deploys to it are refused
with how to update it. Bump `VERSION` whenever the deploy messages change.

**Deploying again.** A runner that comes back after a disconnect gets each unfinished deploy with a fresh download link,
since GitHub's lasts minutes. Any ended deploy can be deployed again from its page: the same commit, with today's setup
and variables (`commit_sha` on the deploy endpoint).

## Open

- Where the settings sit in the app: the project's settings beside its preview, or a Deployments page of its own.
- Whether removing a server, or changing a project's server, stops its environment (`docker compose down`) or leaves
  it running.
- The limit on feature environments per project, and whether plans count them.
- Whether a feature environment's database starts empty or as a copy of staging's.
