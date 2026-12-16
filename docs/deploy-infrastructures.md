# Infrastructures: where each environment deploys

**Status:** phases one, two and three built (a target per kind; a Swarm stack across servers; three managers, a
main server that can be handed over, services placed per server, commands inside a service) · **Builds on:** `docs/preview-branch-environments.md` (machines and the runner)

Today a project deploys every environment to one server (`DeploySetup.machine`). Linking more servers to it only
gives a list to pick that one from. This groups servers into **infrastructures** and lets production, staging and
feature environments each deploy to their own.

## Decisions

- **An infrastructure is what an environment deploys to.** It has one or more nodes, each a linked server. A single
  server is an infrastructure of one node; nothing deploys to a bare server any more.
- **A target per kind of environment.** A project picks an infrastructure for production, one for staging and one
  for feature environments. They may all be the same. Every feature environment goes to the feature target.
- **Ownership moves to the infrastructure.** Shared with the workspace or one project's own, as a server is today.
  Its nodes follow it.
- **One node: today's single-server deploy, kept as it is.** It works, so it stays: the runner runs
  `docker compose up` on that server, the same code path, logs, terminals and checks. An infrastructure of one node
  is that, under a new name; phase one changes no part of the runner.
- **More than one node: Docker Swarm, a second deploy path beside the first.** The infrastructure has managers and
  workers, and a deploy is a `docker stack deploy` on a manager. The runner picks the path by the infrastructure's
  node count; Swarm only starts with the second node, so phase one needs nothing of it.
- **Going back to one node** (removing the others) returns it to the single-server path on its next deploy.
- **We run Swarm, people never type its commands.** The runner on the first manager creates the swarm; a server
  linked into the infrastructure joins it with a token we pass over the runner's connection, not a second command.
  Removing a node drains it first.
- **One manager, then three.** With fewer than three servers the first is the only manager; from three, we promote
  the two oldest others (never two: losing either would stop the swarm). Promoting and demoting are ours.
- **The main server.** One manager is the main: deploys run there, and it holds the router, the registry and the
  code. Losing another manager keeps everything going; losing the main stops deploys and traffic until it is back.
  There is no failover: what is on a server that is gone cannot be copied.
- **Handing over the main.** An owner can make another manager the main. Its runner stops every service pinned to
  it (the registry too), copies their volumes to the next main and starts them there; then the main's subdomain and
  DNS record move, so every address stays, and the router starts there. Removing the main of several hands it over
  first. It is refused while the main is offline.
- **Changing a target moves the environment on its next deploy.** It deploys to the new infrastructure; once it is
  healthy there, the runner takes it off the old one. Its address changes with the server part of it.
- **Names in copy:** "infrastructure", "node", "main server", "manager", "worker". The program on a node stays the runner.

## What Swarm changes for a deploy (phase two)

- **The same Compose file.** The runner reads it with `docker compose config` (variables and `env_file` filled in)
  and writes the stack file from it. What Swarm ignores (`container_name`, `depends_on`, `restart`, …) is left out
  and named in the deploy log; only what it cannot run (`network_mode`, `privileged`, `devices`) refuses the deploy,
  in a sentence naming the service.
- **Images go through a registry inside the servers.** `registry:2` runs as a Swarm service on the main, reached
  only through the router at `blacksmith-registry.<server's address>` over HTTPS, with a password the runner makes.
  No port is published: a Swarm port opens on every interface. The manager builds, pushes, and Swarm hands the
  login to the nodes with each deploy.
- **Volumes and bind mounts stay on the main, unless placed.** A service with either is pinned to the main. An owner
  can place a service that keeps data in named volumes on another server, per environment, on the Server page; its
  volumes are copied there over the encrypted overlay by two one-off Swarm jobs (`tar` over `nc`). A service with a
  bind mount (the code is on the main only) or sharing a volume stays on the main. A server holding a placed service
  cannot be removed. Shared storage is not offered. Volume names match Compose's (`<name>_<volume>`), so data carries
  over between one node and many.
- **The nodes must reach each other** on 2377/tcp, 7946/tcp+udp, 4789/udp and IPsec (ESP), for the encrypted
  overlay. A server that cannot join says which port it could not reach, on its row.
- **Web traffic** enters through the main, where the addresses point and the router runs; the router reaches
  services on any node over the `blacksmith-mesh` overlay.
- **Moving between one node and many** happens on the next deploy: Compose is taken down before the first stack
  deploy, and the stack (and its networks) before Compose comes back.
- **Server commands** on staging across servers run inside one running container of a service the teammate names
  (`docker exec`, by the runner of the server it runs on): there is no Compose project beside the code.

## Data

- `Infrastructure`: `organization`, `project` (null for a shared one), `name`. Its mode (`compose` | `swarm`) is
  worked out from how many of its servers have joined, not stored.
- `Infrastructure` also has `main`, `handing_to`, `removes_main` and `handover_error`.
- `ServicePlacement`: `environment`, `service`, `machine` (where it runs), `moving_to`, `error`; none for a service on
  the main.
- `Machine` gains `infrastructure`, `role` (`manager` | `worker`) and `swarm_error`. Its `project` moves to the
  infrastructure. Its swarm node id comes in its facts.
- `DeploySetup.machine` becomes `production_target`, `staging_target` and `feature_target`, each an
  infrastructure.
- `Deployment.machine` stays: the node that ran it (the main for a stack).
- **Migration:** every machine becomes a one-node infrastructure with its name and ownership, as its manager;
  every setup's machine fills all three targets.

## Pages

- **Server page** becomes the project's infrastructures: the picker lists them; one viewed shows its nodes with each
  one's state, the figures and graphs summed across them, and a node opened shows its own, as a server does today.
- **Deploy targets** sit in the project's deploy settings: three pickers, production, staging and feature
  environments.
- **Linking a server** makes a new infrastructure; **Add a server**, in an infrastructure's menu, adds one to it.

## Order

1. Infrastructures of one node, the migration, and a target per kind. Compose only. **Built.**
2. A second node: Swarm, the registry, the stack file, node ports, one manager and workers. **Built.**
3. Three managers, promote and demote; hand over the main; place a service on another node; server commands on a
   swarm. **Built.**

## Open

- Losing the main without warning: no failover, as its volumes are on it.
- Whether a feature environment may pick its own target, or always takes the project's.
- Bought machines (`preview-branch-environments.md`): whether buying one can make a three-node infrastructure at
  once.
