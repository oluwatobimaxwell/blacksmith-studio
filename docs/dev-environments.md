# Dev environments: a project's dev container on a linked server, previewed live

**Status:** planned, not built · **Builds on:** [deploying to a workspace's own server](previews-on-linked-machines.md),
[ephemeral run sandboxes](ephemeral-run-sandbox.md) (the git gate), [design review](design-review.md) (framing)

A dev environment is the project's dev container, as its `.devcontainer/devcontainer.json` describes it, running on one
of the workspace's linked servers. The project's own dev server runs inside it and is reachable at an address, so an
edit shows in the browser as soon as it is saved, through the dev server's hot reload. No build, no push, no deploy.

## Why on a linked server, through the runner

- **Not in the agent sandboxes.** Their network is internal on purpose, and they run on our platform node. Giving
  them public addresses would put every customer's dev server on our hardware.
  A sandbox's own dev servers, shown only to signed-in members through a router, are planned separately in
  [sandbox dev previews](sandbox-dev-previews.md); this doc stays the linked-server option.
- **The runner already has the rest.** Traefik on 80 and 443 with a certificate per address (`EdgeRouter`), websockets
  passed through (which hot reload needs), framing by the studio (`router_plugin/review.go`), and a shell in the
  browser (`ContainerTerminals`).
- **Not per-commit previews.** Feature environments build each push. That is not live, and stays as it is.

## Decisions

### 1. A fourth kind of environment

- **Dev**, beside production, staging and feature environments. Each belongs to one person and one ticket branch.
- Started from the ticket (Start dev environment), on a server picked in the project's settings, as for the others.
- **One per person per ticket.** Another person on the same ticket gets their own.
- **Who may start one:** anyone who may work the ticket. Only its owner, and the project's owners and admins, may
  open its terminal or stop it.

### 2. Defined by the repository's `devcontainer.json`

- The runner runs the official devcontainer CLI (`devcontainer up`), so `image`, `build.dockerfile`, `features` and the
  lifecycle commands behave as they do in VS Code.
- **Supported:** `image`, `build`, `features`, `onCreateCommand`, `updateContentCommand`, `postCreateCommand`,
  `postStartCommand`, `containerEnv`, `remoteEnv`, `remoteUser`, `forwardPorts`, `portsAttributes` (label only),
  `hostRequirements` (capped by the server's free memory).
- **Refused, with a sentence saying which key:** `mounts`, `runArgs`, `privileged`, `capAdd`, `securityOpt`,
  `initializeCommand` (it runs on the server, not in the container).
- **Ignored:** `customizations` (no VS Code here).
- **`dockerComposeFile` is supported.** The runner already runs Compose. The dev container's service joins the
  router's network, the others stay on the project's own.
- **No `devcontainer.json`:** the environment does not start, and the ticket says what file it needs, with a link to
  an example. Nothing is guessed from the repository.

### 3. Code, and pushing it

- **Cloned and pushed through the git gate.** The runner gets a `GitGrant` over its connection: one repository, the
  ticket's branch, renewed while the environment runs, revoked when it stops. Nothing else on the server can reach
  the repository, as today.
- **Commits are made in the person's name**, as the sandbox signs as the teammate.
- **The working tree lives in a volume per environment**, kept while the environment sleeps, removed when it is
  taken down.

### 4. Live preview

- **One address per forwarded port:** `<port>-<environment>.<server's domain>`. The container joins
  `blacksmith-edge`, so the router reaches it directly and no server port is published.
- **The dev server is the project's to start**, normally from `postStartCommand`. The environment shows each port as
  waiting until it answers.
- **Signed in only.** Unlike a feature environment's link, a dev address asks for a studio sign-in (a forward-auth
  step in the router plugin, checked against the backend). Shared with the workspace's members, never public.
- **Shown in the studio panel**, framed as feature environments are for review, with an Open in new tab beside it.
- **Hosts the frameworks need.** The runner sets `BLACKSMITH_DEV_HOST` (the preview address) and
  `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` in the container. Projects on other frameworks read
  `BLACKSMITH_DEV_HOST` in their own settings (`ALLOWED_HOSTS`, `allowedDevOrigins`); the docs give each one's line.

### 5. Edits

- **The teammate agent** works inside the dev environment when the ticket has one, and its edits show live.
- **The browser editor** (the kit's Monaco editor) saves into the environment.
- **The terminal**, as on deployed containers.
- Changes not yet committed show in the studio's Changes list, read from the environment as they are from a sandbox.

### 6. Sleep and take down

- **Asleep after 30 minutes** with no visit to a dev address, no terminal open and no edit. The container stops, the
  volume stays. Opening the address shows a wake page, as previews do.
- **Taken down** when the ticket's branch merges or is deleted, when its owner stops it, or after 7 days asleep.
  Work not pushed is lost; the ticket warns before the 7 days run out.
- **Rebuilt** when `devcontainer.json` or its Dockerfile changes on the branch, on the next start.

## Not in v1

- **Laptops.** A `share <port>` command that gives a dev server on a developer's own machine the same kind of
  address, over a connection the laptop opens. The next step after this one.
- **Desktop VS Code attached to a dev environment.**
- **Dev environments on our servers** for workspaces with no linked server.

## Build order

1. Runner: `devcontainer up` with the refused keys checked, a volume per environment, the git grant over the
   connection.
2. Addresses per forwarded port, with the sign-in step in the router plugin.
3. The ticket's Start button, status and ports, and the framed preview in the studio panel.
4. Edits: the agent inside the environment, the browser editor, Changes read from it.
5. Sleep, wake and take down.
