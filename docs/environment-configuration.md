# Environment configuration: web services optional, ports given, variables that refer

**Status:** planned, not built · **Builds on:** `docs/branch-deploys.md`, `docs/deploy-infrastructures.md`

A branch's ports cannot be set by hand, as every branch on a server would open the same ones. And a variable can hold only a fixed value, so
`API_URL` cannot follow the address a branch is given.

## Decisions

### 1. Web services are optional, and only ever what Settings names

- **Built.** An environment with no web services deploys: it serves nothing on the web and has no address, as a
  project of workers or jobs wants. Nothing refuses it, and nothing is guessed from the Compose file.
- **Those that are wanted are named once,** in the feature environment's Settings under Configuration (or the
  project's defaults), and every branch deploys with them.
- **Their port in the container is Automatic or set.** Built. Automatic (no port saved) is read from the Compose file
  at the commit each deploy deploys (`WebPorts`), so a branch that changes it is routed to its own; a deploy whose
  file says none is refused in a sentence. The router reaches each container on the Docker network, so this port
  never collides between environments and is never given like a server port.

### 2. Ports given at each deploy, chosen in Settings

**Built.** A service's ports on the server, in Configuration, are **As the Compose file**, **Set here**, or
**Automatic**.

- **Automatic** gives each port its Compose file opens on the server (or the one it listens on, without `ports`) a
  free server port at each deploy, the container side kept. Sent as the `ports` override the runner already writes.
- **Free** means not given to another environment on that server, and not open by any container its runner last
  reported (`Machine.containers`). The runner's own check (`TakenPorts`) still refuses one something else opened since.
- **From `20000`-`29999`**, kept per environment and service (`PortAssignment`, unique on `(machine, published)`):
  the same port every deploy after; another when the environment moves server; given back when a branch is taken
  down.
- **Every branch of a feature environment gets its own**, as it is its own environment.
- **`{env.configs.services.<service>.port}` gives the port given;** before the first deploy, the Variables page
  shows `<given at deploy>`.
- Owned by `PortAssignments` (`applied` at deploy, `shown` for a page, `release` on take down); the override is
  `auto_ports`, a list of services.

### 3. Variables that refer to the environment and to each other

**Built** (the backend; the Variables page's help is phase 3). `VariableReferenceSyntax` (previews) owns the written
form and is checked on save in `VariableRules`; `EnvironmentConfigs` owns what `{env.configs…}` names for a deploy,
reading the Compose file at the deployed commit only when a value names one of its services; `VariableResolution`
fills each value in before the deploy is sent. `{env.configs.name}` is the environment's label, its Compose project's
name. Until ports are given (phase 1), `.port` is the first port the Compose file opens for that service.

- **A value may hold references:** `http://localhost:{env.configs.services.api.port}`, `{env.variables.API_KEY}`.
  Anything else is kept as written; `{{` writes a `{`.
- **What a reference can name**, a closed list:

  | Reference | Is |
  |---|---|
  | `{env.variables.NAME}` | another variable's value, after its own references |
  | `{env.configs.services.<service>.url}` | its address, `https://…`; web services only |
  | `{env.configs.services.<service>.host}` | its address's host name |
  | `{env.configs.services.<service>.port}` | the port it opens on the server: a branch's given one |
  | `{env.configs.services.<service>.target_port}` | the port it listens on in its container |
  | `{env.configs.services.<service>.internal_url}` | `http://<service>:<target_port>`, from another service |
  | `{env.configs.name}`, `{env.configs.kind}`, `{env.configs.branch}` | the environment itself |

- **Resolved at deploy time, by the backend, in one place** (`VariableReferences`), after the variables are layered
  (shared, target, own) and the ports given: the runner receives plain values, so nothing changes on the server.
- **Checked when saved.** An unknown name, a service the Compose file does not have, or a loop (`A` refers to `B`
  refers to `A`) is refused in a sentence naming it. A deploy refuses the same, for a file changed since.
- **Secrets stay secret.** A value that uses a secret holds the secret's text, which the log masks wherever it shows.
- **The Variables page shows what each resolves to** for the environment open, under what was written: kept out of
  sight until asked like every value, never shown for one that uses a secret, or why it cannot be resolved. Built:
  `GET targets/{id}/variables/resolved/` (`TargetVariablePreview`, with `TargetConfigs` for an environment not
  deploying); a feature environment's shows `<branch>` where each branch's own goes.

## Phases

1. **Ports given.** Built: Automatic in each service's ports, `PortAssignments`.
2. **Variable references.** Built. The parser and the closed list above, the check on save, resolving at deploy, masking.
   Done when `API_URL=http://localhost:{env.configs.services.api.port}` deploys as the branch's own port.
3. **The Variables page.** Built: the resolved value under each, a picker opened by `@` or `{env.` (or Insert a
   reference) with a search, and the server's checks, with a service or variable the environment lacks, shown while typing.

## Open

- The range kept for branches' ports, and whether staging and production should be given ports the same way.
- `{env.configs…}` as written, or a shorter `{services.api.port}` / `{variables.NAME}`.
