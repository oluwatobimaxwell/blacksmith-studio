# Agent sandbox: migrating to a full machine per run

**Status:** future, waits on hardware · **Substrate:**
`backend/services/launcher/`, `backend/services/claude_code/Dockerfile`,
`infra/docker-stack.yml`, `infra/egress/` · **Builds on:**
`docs/agent-native-sandbox.md` · **Model:** Claude Code cloud sessions
(code.claude.com/docs/en/cloud-environments)

`docs/agent-native-sandbox.md` gives the agent a shell inside today's
container. This is the next step: a run gets what a developer's machine has,
including Docker, databases and the project's own setup, the way Claude Code's
cloud sessions do. It needs stronger isolation and more hardware than we have,
so it is written down now and built when both are in place.

---

## Where we are when this starts

- One `launcher` on the workspace node starts every sandbox as a plain
  container through the node's Docker socket, so all runs share that node.
- A sandbox is 2 CPUs and 4 GB (`SANDBOX_CPUS`, `SANDBOX_MEMORY_MB`), on an
  internal network whose only way out is `egress`.
- The agent has a full shell, pushes and opens PRs through the git gate, and
  the box holds no secret (the model gate). Registries are on the allowlist.

## What the cloud sandbox has that we will not

| | Claude Code cloud | After `agent-native-sandbox` |
| :-- | :-- | :-- |
| Isolation | a VM per session | a container on a shared node |
| Toolchains | Python, Node 20–22, Ruby, PHP, Java, Go, Rust, C/C++ | Python 3.12, Node 22 |
| Services | PostgreSQL 16, Redis 7, Docker + compose | PostgreSQL (`start-postgres`) |
| Project setup | setup script as root, snapshot reused ~7 days; repo `SessionStart` hooks | none |
| Network | None, Trusted, Custom, Full; DNS audit trail | one fixed allowlist: storage and package registries |
| Size | 4 vCPU, 16 GB, 30 GB disk | 2 CPU, 4 GB |

## Decisions

1. **Isolation before Docker.** Docker inside a plain container needs it
   privileged or given the host socket, which hands the node to whatever the
   repo runs. The runtime changes first, in two stages:
   - **Sysbox** on the existing Docker nodes. Docker inside a run without
     privileged mode; no new hardware, only the runtime installed and
     `runtime: sysbox-runc` set by the launcher.
   - **MicroVMs** (Firecracker or Kata) when we host code whose authors we do
     not trust enough to share a kernel with. Needs hardware virtualization
     (`egrep -c '(vmx|svm)' /proc/cpuinfo` above zero), so a dedicated server
     rather than a VPS.
2. **A full image.** The sandbox image grows toward the cloud one: the common
   toolchains, PostgreSQL and Redis installed but stopped, Docker, `gh`, `jq`,
   `rg`. The agent starts services itself.
3. **Per-project environments.** A project carries a setup script (runs as
   root before the agent starts) and a network level. The first run's
   filesystem is committed as that project's image and reused until the script
   or network changes, or after seven days. Repo `SessionStart` hooks run as
   they do locally.
4. **Network levels.** `egress` takes the project's level instead of one list:
   None, Trusted (registries, Docker Hub, GitHub raw, cloud SDKs; the default),
   or Custom. Every request is logged by hostname.
5. **Project secrets through the proxy.** When a project needs an API key, the
   egress proxy attaches it per host after the request leaves the box. Never as
   an environment variable.
6. **Runs spread across nodes.** Sandboxes already clone through the git gate,
   but the launcher is still pinned to the workspace node and is one replica,
   because the reconciler asks whichever launcher answers. One launcher per
   sandbox node, and a reconciler that asks each, lets runs land anywhere.

## What it costs

- **Machine:** about 2–5 cents a run at 2 CPU and 4–8 GB for 30 minutes.
  Small next to the model tokens of the same run.
- **Tokens:** the larger change. Runs that test spend more turns.
- **Capacity:** a run with Postgres or a compose stack needs 4–8 GB, so
  parallel runs are about node memory ÷ 6 GB. A 48–64 GB dedicated server holds
  about 6–10 alongside nothing else.
- **Disk:** a cached image per project, several GB each.
- **Idle:** our own nodes cost the same with no runs. Managed sandboxes (E2B,
  Modal, Daytona, Fly) bill per second instead, for more per hour and no ops.

## Ready when

- A sandbox node with at least 32 GB free of the stack's own services, ideally
  a dedicated server so microVMs are possible.
- `agent-native-sandbox` shipped, so the box already holds no secret.
- Run size and per-plan capacity decided with pricing (`docs/run-capacity.md`).

## Order

1. Sysbox on the sandbox node; launcher sets the runtime.
2. Full image; Docker, PostgreSQL and Redis available in a run.
3. Network levels and per-project setup scripts with the snapshot cache.
4. Launchers on more than one node.
5. MicroVM runtime on a dedicated server, when tenants call for it.
