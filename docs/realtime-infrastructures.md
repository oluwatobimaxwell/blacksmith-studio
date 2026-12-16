# Live Infrastructures: push instead of polling

**Status:** built 2026-11-21, not committed.

## Why

Every Infrastructures screen asks the backend again and again:

| Screen | Asks every |
|---|---|
| Machines and infrastructures (servers, their state) | 5 s |
| Server metrics | 60 s |
| A running deploy (state, stages, build log) | 3 s while running |
| Deploy lists (environment, target, project) | 3 s while one runs |
| Runtime logs | 2 s |
| Service moves | 3 s while one moves |

Each open tab repeats every request. Most answers say nothing new, and changes arrive late. The runtime logs only flow while someone keeps asking, because each read renews the runner's follow.

Yet the backend already learns everything the moment it happens: the runner sends every report, log line, stage and result over its own socket, and all of it arrives through one table, `RECEIVED` in `apps/machines/consumers/agent.py`. The browser already holds a socket too: `realtime_v2` (`/ws/v2/`, `useWebsocket`). The gap is only the hop between them.

## Words

A browser cannot take webhooks: a webhook is a server calling another server's address. This plan pushes over the app's own realtime socket. Real webhooks are for server to server; see "Later".

## Decisions

- **One road.** The backend publishes with `RealtimeBus` topics after the write commits; the browser listens with `useWebsocket`. No second socket, and no new library.
- **Messages carry the data, not "go fetch".** A deploy's new state, a log batch, a server's report: each page renders from what the message says, per the realtime v2 rule (keep the channel's history in the client, refetch only where a page truly needs it).
- **First load stays HTTP.** A page fetches its state once, then applies messages over it. After the socket reconnects, it fetches once more to fill the gap. No polling fallback; the page shows the socket's state ("Live", "Reconnecting").
- **One owner per event.** Each app gets one publisher class (`DeployEvents` in deployments, `MachineEvents` in machines), called by the services that already handle the runner's messages. Views and serializers never publish.
- **Channels:**
  - `project:<id>` (exists): deploys, stages, results, service moves of that project's environments.
  - `workspace:<id>` (new): servers and infrastructures, which belong to the workspace and are shared between projects. Who may join: the same people who may list the workspace's machines.
  - `deploy:<id>` (new): one deploy's build log, too much to send to everyone on the project. Who may join: whoever may open that deploy.
  - `runtime:<deploy id>` (new): what a served deploy runs, its containers and its log lines. The same people as `deploy`. Apart from it so reading an old deploy's build log never sets a server following.
- **Runtime logs follow while someone watches.** Joining `runtime:<id>` tells the runner to follow. The socket that joined renews the follow every 40 seconds on the server side, until it leaves or drops. No reader polling keeps it alive, and a closed tab stops it by itself. The AI teammates' `runtime_logs` tool still asks the runner directly, as it reads over HTTP.

## Events

| Event | Channel | Says | Sent when |
|---|---|---|---|
| `deploy` | project | deploy id, environment, target, state, stage and service, times | it starts, changes stage, ends |
| `deploy_log` | deploy | the text added, where it starts, where the log ends | each batch from the runner |
| `runtime` | runtime | containers, whether the server is there, when it reported | each report from a server near it, or a drop |
| `runtime_log` | runtime | lines, the cursor of the newest | each batch while followed |
| `infrastructure` | workspace | the infrastructure as listed, each server as it last reported | a report, arrival, drop, role change, handover |
| `machine_sample` | workspace | which server | the minute's sample is kept; its charts read again |
| `placement` | project | which environment | a move starts or ends; its placements read again |

Numbered lines (`deploy_log`, `runtime_log`) let a page notice a gap and read just the missing part once, from the cursor it already has. One `infrastructure` message keeps both the infrastructures and the machines lists current, as each lists the same servers. Placements and charts are worked out on request, so their messages only say what to read again; deploy lists change a deploy in place and read again when one is new to them or just ended, as what an environment serves may change then.

## Phases

1. **Ground.**
   - Channel kinds `workspace` and `deploy`, with their policies.
   - Policies may run something while a socket is joined; this is where the runtime log follow lives.
   - The new event types, mirrored on the frontend.
2. **Deploys.**
   - `DeployEvents` from deploy start and from `DeploymentProgress` (log, stage, finish).
   - The deploy page, its stages and build log, and every deploy list render from them.
   - Polling is removed from `use-deployment`, `use-environment-deployments`, `use-deploy-targets` and `use-environments`.
3. **Runtime logs.**
   - `RuntimeLogs.receive` publishes each batch.
   - The follow moves from reads to joins.
   - The Logs tab and service drawer render from `runtime_log`.
   - `use-deployment-runtime` stops polling, and `useCursorQuery` goes once nothing uses it.
4. **Servers.**
   - `MachineEvents` from `MachinePresence` (report, arrived, gone), `MachineSamples.record`, `ServicePlacements` and `MainHandover`.
   - The Overview, Servers, workspace Machines and placement cards render from them.
   - `use-machines`, `use-infrastructures`, `use-machine-metrics` and `use-service-placements` stop polling.
5. **Clean up.** Delete what the moves left unused: poll intervals, the read-driven follow, and helpers. Each phase ends with its own polling removed, so no screen runs both ways for long.

## Frontend shape

- `packages/common/src/live/deploys/` and `live/servers/` hold the subscriptions: `useOnDeploy`, `useOnDeployLog`, `useOnRuntime`, `useOnPlacement`, `useOnInfrastructure` and `useOnMachineSample`.
- The query hooks that read once over HTTP use them, folding messages in through pure helpers beside them (`appended-log`, `appended-runtime`, `with-deployment`, `with-infrastructure`), each tested on its own.
- Pages and components keep their props. Only the hooks they call change.

## Boundaries

- The runner protocol does not change. It already pushes.
- No polling stays on these screens. A dropped socket reconnects and reads once.
- Secrets stay masked before anything is published. Log lines are published as the runner masked them.

## Later, outside this plan

- **Other polling in the app:** notification badges, calls and meetings, the jobs trial setup, the codebase graph, chat usage and previews. Each moves to the same road, one area at a time.
- **Previews need real webhooks.** The preview host answers only when asked, so it should call the backend when a release or its logs change. The backend then pushes to the browser like everything above.
- **Durable logs** (`docs/observability-vector-victoria.md`): the live tail keeps this push road.
