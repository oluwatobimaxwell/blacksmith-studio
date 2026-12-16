# Agent-native sandbox: a teammate that runs, commits, pushes and opens the PR

**Status:** steps 1–3 built, not yet deployed; step 4 planned · **Substrate:** `backend/services/claude_code/`,
`services/developer/container/`, `apps/sandboxes/`, `infra/egress/` ·
**Depends on:** `docs/ephemeral-run-sandbox.md` · **Later:**
`docs/agent-sandbox-vm-migration.md`

Today a teammate can only read and edit. It cannot run the repo's tests,
commit, push, or open the pull request; the pipeline does those after it stops.
This gives the agent a full shell inside the per-run container we already
have, so it works the way a developer does: change, run the tests, fix,
commit, push, open the PR.

It stays on the current container method. The move to microVMs, Docker inside
a run, databases and per-project environments waits for more hardware and is
written up in `docs/agent-sandbox-vm-migration.md`.

---

## Where runs happen today

- `AGENT_SANDBOXES_ENABLED` on: `SandboxRunner` asks the `launcher` for a
  container on the workspace node. It commits and pushes through the git gate.
- Off (the default in `infra/docker-stack.yml`): the shared sidecar, then
  `PatchLanding` applies the patch on the host and pushes.
- Either way, `PullRequestStep` starts a second session to describe the branch,
  then `TaskPrService.create_pr` opens the PR with the assignee's OAuth token.
- The agent's permissions come from `Config.WRITE_TOOLS` under
  `permission_mode='dontAsk'`. The image is `python:3.12-slim` plus Node 22 and
  git. A sandbox is 2 CPUs and 4 GB.

## Decisions

1. **Only in the sandbox.** The shared sidecar keeps today's allowlist. A
   third `RunMode`, `sandboxed`, is picked for writing runs only when the
   container's own environment says it is one (`SANDBOXED=1`, set by the
   launcher and `AgentSandbox`), never from a request field. Reading runs in a
   sandbox stay readers.
2. **Full `Bash`** in that mode, 120 turns, commands up to ten minutes. The
   agent commits as it goes and pushes with `git push origin HEAD`, signed as
   the teammate (`AgentSandbox.sign_as`). `SandboxRunner` commits and pushes
   what is left, and pushes a branch the agent moved even when nothing was left
   to commit.
3. **PostgreSQL in the image**, stopped; the agent runs `start-postgres`, which
   starts one under `/tmp` as the unprivileged user and prints its
   `DATABASE_URL`. yarn is on through corepack.
3. **Push stays scoped by the git gate.** Any branch but the default, the chat's base and those GitHub
   protects; deletes only of branches the sandbox pushed; no tags; credential outside the box (`PushPolicy`).
4. **No secret in the box, and the gate is the meter.** The model gate
   (`apps/sandboxes/services/model_gate/`, served at `/model-gate/`) holds
   `CLAUDE_CODE_AUTH_TOKEN` and forwards `v1/messages` and
   `v1/messages/count_tokens` to `MODEL_GATE_UPSTREAM`, streaming. Neither the
   launcher nor the container holds the key, and `egress` no longer allows the
   model hosts.
   - **A grant per run.** `ClaudeCode` is given a `ModelAccess`; each run opens a
     `ModelGrant` recording who pays and under which heading, and closes it as
     the run ends. The run sends the gate's address and its grant as `model`;
     the sidecar sets them as the CLI's `ANTHROPIC_BASE_URL` and
     `ANTHROPIC_AUTH_TOKEN`, so the grant travels as a bearer token and never
     appears in a URL or an access log.
   - **Every answer is counted at the gate.** Its usage is read as it streams
     past and written as a `ModelCall` before the answer's last bytes go on. A
     program the agent starts that uses the grant is counted the same way.
   - **Billed when the run closes its grant**, with the run's own `Spend`, one
     ledger row per model (credits round up per row, so calls are summed).
     The sidecar's own figure is no longer billed for gated runs.
   - **Nothing escapes.** A closed grant is refused. Calls a run never settled
     (its worker died, or a request finished after the grant closed) are billed
     by the reconciler's `unbilled` pass to the grant's payer, five minutes on.

5. **The git gate grows an API half.** Repo-scoped GitHub REST plus the pull
   request operations, with `GH_TOKEN=proxy-injected` in the box so `gh pr
   create` works. PR calls go out with the assignee's OAuth token, so the PR is
   theirs, as in `TaskPrService`. Everything else on the API is refused.
6. **The pipeline keeps the record.** A PR the agent opened is found by branch
   and linked to the task (`PullRequestService.get_or_create`).
   `PullRequestStep` opens one only when none exists, so the second describing
   session goes away for runs that opened their own.
7. **Package registries through egress.** `EGRESS_ALLOW` gains PyPI, npm,
   yarn and their file hosts, so a run can install the repo's dependencies.
   Tolerable because decision 4 leaves nothing in the box to take.
8. **Guardrails on top, not instead.** `CommandGuard`, a `PreToolUse` hook,
   refuses printing the environment, reading `/proc/*/environ`, `ssh`/`nc` and
   friends, and `curl`/`wget` to anything but localhost, telling the agent why
   and logging it. The prompt says what the agent may do and must not. Neither
   is a security boundary; the container, the gates and the egress allowlist
   are.

## Command output

A command step opens to what the command wrote, live while it runs.

- **Sidecar.** In a sandbox, `CommandGuard` wraps each command so `tee` copies
  its output to a file named after the tool call; `CommandLog` reads the files
  as they grow and emits `tool_output`. Every `Bash` result also carries its
  output (the last 64k characters) as `tool_result.output`; `CommandOutputs`
  drops it from every other tool's result, which is the repository's content.
- **Backend.** Steps carry their tool call as `ref`. `WorkTrail` keeps each
  command's output beside the steps (Redis hash, 64k tail, same TTL), and
  `TaskRunTrail.outputs` keeps it once the run ends. `task_output` sends the
  output's latest 16k as it grows; `GET /tasks/<id>/runs/<run>/output/<ref>/`
  reads all of it.
- **Studio.** A command with a `ref` opens a Command panel: the server's copy,
  then the socket's while it runs, then the whole of it once it finishes.

## Edited files

An edit step opens to the file as that edit left it, read from the sandbox,
so it shows while the agent works rather than once it has pushed.

- **Sidecar.** Tool events carry the `path` they touch, whole.
- **Runner.** `FileEdits` pairs each edit tool call with its result and, once
  it lands, reads the file back in the container (`AgentSandbox.change_since`:
  `git diff <base> -- path`, a new file marked intended-to-add first). It yields
  a `file_change` event with the change in GitHub's file shape; a patch past
  200k characters is sent without its patch, as GitHub does.
- **Backend.** Kept beside the step by `ref` (`WorkTrail.keep_file`, Redis hash),
  archived as `TaskRunTrail.files`, sent on `task_output` as action `file`, and
  read with `GET /tasks/<id>/runs/<run>/file/<ref>/`.
- **Studio.** `StepFileDiff` shows that copy; a step without one (from before,
  or a run outside a sandbox) falls back to `FileDiff`, the branch or the pull
  request. The whole-change preview is unchanged.

## Boundaries

- No Docker inside a run, no Redis, no toolchains beyond the image's Python 3.12
  and Node 22. A repo whose tests need those cannot run them here.
- No merging, no branch deletes, no pushes outside the run's branch.
- Reads and code review keep the read-only mode and the shared sidecar.
- The agent's shell runs as the same user as the service in the container.
  Acceptable once the box holds no secret; the container dies with the run.

## Open questions

- **Turn budget.** Test runs cost turns; `WRITE_MAX_TURNS` probably rises for
  the sandboxed mode, and with it the spend per run.

## Order

1. Model gate; token out of the container env and the launcher. **Built.**
2. `sandboxed` run mode: full `Bash`, commit, push; prompt rewrite; guardrail
   hook; raised turn budget; PostgreSQL in the image. **Built.**
3. Registries on the egress allowlist. **Built.**
4. Git gate API half: repo-scoped REST and PR operations, `gh` with
   `proxy-injected`; PR linking by branch.
