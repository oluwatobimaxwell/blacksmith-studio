# Infrastructure first: deployments v2

**Status:** built, beside v1 (`docs/deploy-infrastructures.md`), whose deploys it keeps. Runner version 11. How the build
differs from this text is under "As built".

In v1 an infrastructure appears as a side effect of linking a server, and a project points its three kinds of
environment at one from three dropdowns in its Settings. Its deploy settings (Compose file, web services, variables)
are the same everywhere it deploys.

v2 keeps all of that working and starts from the project. A project's Deployments section has its infrastructures:
one for production, one for staging, one for feature environments, or one for all three. Each is made on purpose and
has servers added to it. Each is one server or a swarm by how many servers it has. The project's deploy settings are
its defaults, and each infrastructure it uses can override any of them.

## What stays as v1

- **The runner and deploys.** Compose on one server; a Swarm stack from the second. Also kept:
  - the registry and the main server, and handing the main over;
  - placing services with data, and commands inside a service;
  - moving an environment, and taking it off the infrastructure it left.
- **`Infrastructure` and its servers.** It is still the workspace's or one project's own, and a shared one still
  serves several projects.
- **An environment's own pages:** overview, history, logs, variables.

## Decisions

- **A target is a project's use of an infrastructure for one kind of environment:** production, staging or feature
  environments. A project has at most three, and any of them may share an infrastructure. The target is where
  overrides live, because one infrastructure may serve several projects, each with its own needs.
- **An infrastructure is made on purpose,** from the project or the workspace. It has a name, and it is the
  project's own or shared. It starts empty, with a next step to add a server.
  - From the project, making one also makes it the target of the kinds picked ("New infrastructure for production").
  - Using another of the workspace's shared ones is "Use a shared infrastructure".
- **One server or a swarm is decided by how many servers have joined,** as in v1. The infrastructure's page says
  which it is now, and what changes when a second server joins.
- **Overrides:** the project's deploy settings are the defaults. A target sets only what differs, and everything it
  leaves alone follows the project. A changed default reaches every target that does not override it.
- **The shortcut for one server.** In a project with nowhere to deploy, "Link a server" does three things in one go:
  - makes an infrastructure named after the server, the project's own;
  - adds the server to it;
  - points all three kinds at it.
  The result is the same as doing them one by one.

## What a target can override

Each override applies to the environments of that kind, on that infrastructure, for that project only.

| Setting | Project default | Override on a target |
|---|---|---|
| Compose file | `compose.yml` | Another path, e.g. `compose.prod.yml` |
| Extra Compose files | none | Files layered over it, in order, e.g. `compose.monitoring.yml` |
| Web services | The services the web reaches, with their ports | Another set, or other ports |
| Variables | Shared, then each environment's own | A layer between them: shared, then the target's, then the environment's |
| Replicas | 1 per service | How many of a service run. Across servers this is `deploy.replicas`; on one server, Compose's `scale` |
| Resources | none | A service's CPU and memory limits and reservations |
| Rolling updates | Swarm's default | Across servers: how many tasks update at once, the wait between, and rollback on failure |
| Health wait | The deploy's limit | How long a deploy waits for services to be healthy before it fails |
| Placement | The main server | A service with data on another server (v1's placements, kept per environment) |
| Branch | The default branch | Production's or staging's branch (already per environment; shown here) |
| Deploy on push | The environment's trigger | Already per environment; shown here |

**Not overridable:** the repository, and the services a Compose file defines; overrides only change how the services
it has run. Secret values follow the variables' rules: a secret set on a target is as hidden as any other.

**How they are applied.** The runner already layers its own Compose files over the project's (routes, variables,
images). A target's replicas, resources, rolling updates and health wait become one more of those files, written per
deploy and laid over the project's files before the stack file is made. Compose file, extra files, web services and
variables are sent with the deploy, as now.

## Pages

**The project's Deployments section.** Its Server tab becomes **Infrastructure**:

- **Three rows: Production, Staging, Feature environments.** Each shows:
  - its infrastructure, with its servers' state and how it deploys;
  - how many settings it overrides.
  A kind with none shows "New infrastructure" and "Use a shared one".
- **One opened** shows:
  - **Servers:** each server's state, role and Main badge; "Add a server"; "Make main server"; a handover under way.
  - **Overrides:** every setting in the table above, each beside its project default, set or reset to the default.
  - **Services:** the services with data, and the server each runs on.
  - **Details:** its name, whose it is, and which other projects deploy to it, if any.
- **Settings** keeps the project's defaults: Compose file, web services, variables. Each one says how many targets
  override it.

**The workspace's Settings, under Machines**, lists every infrastructure with the projects and kinds that deploy to it,
for admins sharing one between projects.

## Flows

1. **One server:** in the project, "Link a server", run the command, then deploy. The infrastructure exists, named after
   the server, and is the target of all three kinds.
2. **Separate production:** Infrastructure, then Production, then "New infrastructure", then add three servers. The
   next production deploy runs there as a swarm, and production is taken off the one it shared with staging.
3. **Production differs:** on production's target, set web to 3 replicas with 1 CPU and 512 MB each, add
   `compose.prod.yml`, and add `SENTRY_DSN` to its variables. Staging still deploys with the defaults.
4. **Sharing:** Blog uses Shop's staging infrastructure (Staging, then "Use a shared one"). Each project keeps its
   own overrides on it.

## Data

- **`DeployTarget` (new):** `setup`, `kind`, `infrastructure`, and `overrides` (JSON, holding only what differs).
  Unique on (setup, kind).
  - It replaces `DeploySetup.production_target`, `staging_target` and `feature_target`.
  - The migration makes a target for each one set, with no overrides.
- **Target variables:** `PreviewVariable` gains a target, beside its shared and per-environment ones.
- **`DeployTargets` (new service):**
  - the one owner of the resolved settings: project defaults merged with a target's overrides;
  - `EnvironmentDeploys` asks it, and nothing else merges.
- **Infrastructures can be made empty:** `POST .../infrastructures/` with `{name, project?}`.
- **New target endpoints:**
  - `PUT .../targets/<kind>/` with `{infrastructure}`;
  - `PATCH .../targets/<kind>/overrides/`;
  - `DELETE` to reset one override.
- **Runner:** one more override file: replicas, resources, `update_config` and health wait. It is version 11.

## Compared with v1

| | v1 (built) | v2 (this) |
|---|---|---|
| Where you start | Link a server; an infrastructure follows | Make one per kind in the project, or use a shared one |
| A project's infrastructures | One at a time through a picker | Production, staging and feature side by side |
| One server or a swarm | By the number of servers | The same |
| Sharing between projects | Yes | Yes, each project with its own overrides |
| Deploy settings per infrastructure | The same everywhere | Project defaults, any of them overridden per target |
| Replicas, resources, rolling updates | Only through the Compose file | Per target |
| Backend work | Done | `DeployTarget`, target variables, a merge service, endpoints |
| Runner work | Done | A target override file, version 11 |
| Frontend work | Done | The Infrastructure tab rebuilt around three targets |

## Also decided

- **Feature environments share one target.** An admin sets the feature target's infrastructure and overrides once,
  and every feature environment deploys there with them. A feature environment never picks its own.
- **Replicas on one server are offered.**
  - Compose names one container per replica (`<project>-<service>-<n>`), so the runner's override file drops the
    service's `container_name` once it runs more than one.
  - A service that publishes a fixed host port cannot run several on one server. Setting more than one replica on it
    is refused, in a sentence naming the port. Web traffic goes through the router and needs no published port.
- **Targets are fully isolated.**
  - Nothing is copied from one target to another, and a target's overrides never reach another's.
  - A target starts from the project's defaults and sets only what is particular to it: production's settings are
    production's alone.

## As built

- **A target's variables** are a set in the Variables section ("Production target", "Staging target", "Feature
  target") beside the shared set and each environment's own. They are not on the Infrastructure page, so every
  variable is edited in one place.
- **Resetting an override** is the same `PATCH` with the key given as null; there is no `DELETE`.
- **Who changes a target:** the project's managers, as for the setup today. Making an infrastructure is for the
  workspace's owners and admins.
- **Resources:** the editor sets CPU and memory limits. Reservations are taken by the API, not shown in the editor
  yet.
- **The setup's API** still answers `production_target`, `staging_target` and `feature_target` beside `targets`, so
  anything reading them goes on working.
- **Health wait:**
  - on one server, `docker compose up --wait --wait-timeout`;
  - across servers, a limit on `docker stack deploy --detach=false`.
