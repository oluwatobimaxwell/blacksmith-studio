# Preview settings and branch environments

**Status:** machines linked and managed (built); previews on them and branch environments not built · **Builds on:** `docs/preview-environments.md`

Today a project has one preview, always on its default branch, redeployed on every push. This moves its setup
into settings an admin controls, and lets other branches run a copy of the same setup.

## Decisions

- **Settings, one per project.** Source branch (the repository's default branch unless changed), trigger, add-ons,
  database size, sleep policy, variables. The environment on the source branch is the **main** one, assumed to
  be staging.
- **Triggers for now: on push, or manual.** On push deploys every push to the source branch; manual deploys only
  when someone presses Deploy. Schedules later.
- **Who may change them:** the project's managers, and anyone given the new "manage previews" permission on the
  project.
- **Branch environments, on request.** A Deploy button on a ticket's Preview page (and the project's previews
  page, for any branch). It copies the main setup; only the branch differs. A limit per project, and taken down
  when its branch merges, its ticket closes, or it is idle.
- **Variables inherited, changeable per branch.** A branch environment reads the main's variables, and any of them
  can be overridden on that environment. An override stays until removed; a change to the main reaches every
  branch environment that has not overridden that key.
- **Data copied from the main.** A new branch environment's database starts as a copy of the main's, then runs
  its own migrations. Its own data from then on; "Refresh from main" copies it again.
- **A Docker recipe, for projects not from a blueprint.** The blueprint recipe stays as it is. The new one builds
  from the repository's own Dockerfiles, configured in the settings.

## Data

- `PreviewSettings` (one per project): `source_branch`, `trigger` (`push` | `manual`), add-ons, database size,
  sleep policy, `recipe` (`blueprint` | `docker`) and, for Docker, its services.
- `PreviewEnvironment` gains `kind` (`main` | `branch`) and `branch`; one main per project, any number of branch
  environments up to the limit. Today's one-to-one with the project becomes many-to-one.
- `PreviewVariable` gains an optional environment: none is the main's value, one is that environment's override.
- A per-project grant, `manage_previews`, checked beside "can manage the project".

## Docker recipe

Configured per service in the settings: name, Dockerfile path and build context, the port it listens on, the
paths routed to it (one service takes `/`), a health check path, and an optional start command. Add-ons are
handed to every service as the variables the blueprint recipe already uses (`DATABASE_URL`, `REDIS_URL`).

## Machines

Compute is attached to a workspace, and previews deploy to the workspace's machine instead of a server fixed in
our configuration. Built first; previews move onto it after.

- **Two ways to attach one.** An admin connects their own server, the way Dokploy does, or buys one from us.
  A bought machine is one we create through a cloud provider and connect for them; after that it is the same as
  any other.
- **A connect link.** Attaching a server gives a one-line command carrying a join token; run on a machine with
  Docker, it installs the agent, which registers the machine with the workspace. A bought machine runs the same
  command on first boot. SSH install, Dokploy-style, can come later.
- **The agent.** Our preview host and a connection to us that the machine opens itself and keeps open: no port to
  open on the customer's network, and we know at once when a machine drops off. Health, capacity and agent
  updates go over it.
- **Previews on it.** The preview settings pick one of the workspace's machines for the main environment; branch
  environments run on the same machine. A full machine says so rather than queueing silently.
- **Owned by the workspace.** Workspace owners and admins attach, buy and remove machines; any of its projects may
  deploy to them. One workspace's previews never share a machine with another's.

**Built: linking and managing.** Workspace settings → Machines (owners and admins, `can_manage_machines`). Linking
makes a `Machine` waiting with a one-time join token (24 hours, hashed) and the command
`curl -fsSL $SITE_URL/api/machines/install.sh | sh -s -- <token>`. The script checks Docker and starts the agent
(`backend/services/machine_agent`, image `blacksmith-machine-agent`, built on deploy, public on GitHub) with the
Docker socket, the Docker data directory read-only and a volume for its secret, then waits to say whether it linked.
The agent swaps the token for a secret once (`POST /api/machines/join/`) and keeps `wss://…/ws/machines/agent/`
open with it, reporting facts, usage and its containers (grouped by preview, Compose project or Swarm stack) every
15s, and reconnecting with backoff. We keep the address it connects from and check ports 80 and 443 there (public
addresses only). Silent 90s means offline (`machines.sweep`). Removing a machine tells its agent, which takes its own
container off the server; an agent removed while offline is refused on its return and does the same. The agent
connects to `MACHINE_AGENT_URL` (`SITE_URL` but in local development, where it is `http://host.docker.internal:8011`).

**Wording.** In conversation and docs the program on a linked server is the **runner** (the machine runner). The code
calls it the agent (`services/machine_agent`, `MachineAgentConsumer`, `MACHINE_AGENT_*`) and keeps that name; it is
not an AI agent. What people read names neither: the copy talks about the server and Blacksmith Experience ("Server
connected", "Blacksmith Experience is taken off the server").

**Order:** machines and the agent (built); previews deploying to a chosen machine; buying a machine through one provider;
its monthly charge, on top of the plan, like extra seats.

## Open

- The cloud provider for bought machines (Hetzner, DigitalOcean or AWS), and pricing: provider cost plus a margin,
  or fixed tiers.
- Workspaces without a machine: keep today's shared preview server as a free start, or require a machine.
- Whether the teammate's sandboxes run on attached machines later; if so, the agent is shaped to run more than
  previews from the start.
- What becomes of a bought machine's environments when its payment fails.
- The limit on branch environments per project, and whether plans count them.
- Copying the database: a dump of the main's at request time; size limits and how long it may take.
- Whether a manual-trigger main environment should still show "N commits behind" its branch.
