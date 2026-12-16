# Project sandbox

**Status:** shipped — `pr_review_v2` is deleted and every caller is on this
path · **Spike:** passed — a real task review returned validated findings in
200s against a live apprentice repo · **Update:** the codebase study is gone
and planning proposes from the checkout, see *The study, and why it went* ·
**Update:** this sandbox writes as well as reads now, and that half is leaving
it — see *Writing, and why it leaves*

How we talk to a project's codebase, and to Claude Code about it.
`backend/services/developer/`.

---

## Why this exists

Three things only ever happen together. You cannot review code you have not
cloned. You cannot clone without a credential. You cannot do either without
somewhere on disk to put it. Today those live in three different apps and each
reaches into the others: `RepoCloneService` sits under `apps/ai/` while minting
GitHub installation tokens, four separate modules each define where a checkout
lives, and the reviewer imports across app boundaries in both directions.

One package, with the boundaries drawn inside it instead of between apps — and
outside `apps/` entirely, because it owns no models, no migrations and no URLs.
It is a capability the apps call, so it sits beside `clients/` and `utils/` at
the backend root rather than inside any one app.

The second reason is what Claude Code changes about review. `pr_review_v2` sent
a diff to a model and asked what was wrong with it; most of its 4,500 lines
existed to cope with a diff that does not fit in a context window —
`_pack_batches`, `_run_chunked_review`, `_retry_smaller`, `_reduce_summary`, a
hand-rolled `read_file` tool, a whole inference adapter. An agent with the
repository open needs none of that, and can answer questions a diff cannot: that
the helper being added already exists two directories over, or that the line
being restored was deliberately removed twice before.

What did **not** turn out to be chunking machinery is the memory: the incremental
filter and the prior-review composer are about not saying the same thing twice,
which an agent does not solve for you. Those moved across intact, into `prior/`.

---

## The two rules

Written down because they are the whole point of the structure:

> **Nothing outside `github/` runs git or holds a token.**
> **Nothing inside `claude_code/` knows what GitHub is.**

The first keeps every credential and every subprocess in one reviewable place.
The second keeps the agent client reusable — it is handed a path and a prompt,
and has no idea whether the thing it is reading came from GitHub.

---

## Structure

```
backend/services/developer/
├── developer.py               ProjectSandboxDev — the way in
├── github/
│   ├── manager.py             GithubManager
│   ├── repository.py          clone / pull
│   ├── pull_requests.py       PR reads and posting
│   └── anchors.py             which lines may carry a comment
├── claude_code/
│   ├── client.py              ClaudeCode
│   ├── transport.py           SidecarTransport — and the wire format
│   └── prompts/find.py
├── review/
│   ├── reviewer.py            CodeReviewer — review / publish / reply
│   ├── result.py              ReviewPass — the four ways a pass ends
│   ├── prompt.py              the review instruction
│   ├── findings.py            the JSON shape the agent is held to
│   ├── severity.py            ordering is load-bearing
│   ├── publisher.py           findings → GitHub comments
│   ├── verdict.py             what we call it, which GitHub may not agree with
│   ├── config.py              min severity, bot login, thread cap
│   ├── rounds/                the durable record the two gates read
│   ├── prior/                 last round, and what has moved since
│   ├── delivery/              round, thread mirror, notification, banner
│   └── replies/               the pull request conversation
└── planning/
    ├── proposer.py            SprintProposer — what the sprint is
    ├── planner.py             SprintPlanner — what it takes
    ├── plan/                  the shapes the agent is held to
    ├── prompts/               what it is asked, block by block
    └── team/                  who it is for, and who takes what
```

There was a `study/` here: one `ClaudeCode.ask` that wrote a prose
description of the repository, persisted against the commit it described.
It is gone. Everything that needed to know what was in a repository now
opens the repository — see **The study, and why it went** below.

---

## The classes

### `ProjectSandboxDev`

A developer working in a project's sandbox — the one thing here that behaves
like a person on the team. It keeps a checkout current, reads the codebase,
reviews a teammate's pull request, and tidies up after itself. Everything else
in the package is a tool it picks up, and none of it is exported.

```python
class ProjectSandboxDev:
    def __init__(self, project: Project)

    @property
    def path(self) -> Path                    # /workspace/<project.id>

    def ensure_ready(self) -> Path            # present and current
    def exists(self) -> bool
    def cleanup(self) -> bool                 # remove this checkout

    @classmethod
    def discard(cls, project_id) -> bool      # remove one by id

    def review(self, task, *, persona='') -> ReviewPass
    def publish_review(self, task, outcome, *, persona='') -> Review | None
    def reply(self, task, *, persona='') -> str | None
    def ask(self, prompt) -> str | None
    def find(self, what) -> str | None
    def watch(self, prompt, *, schema=None, kind=Spend.QUESTION) -> Iterator[dict]
```

`ensure_ready` is what everything else goes through, and it is called *for* you:
`review()` refreshes the checkout before constructing a reviewer, so there is no
call order that reviews a stale one.

`discard` is a classmethod on purpose. The usual reason to remove a checkout is
that the project is gone — archived, or deleted outright — and there is no row
left to build a developer from.

`review()` reads and `publish_review()` writes, and the split is strict: no
round, no comment, no mail and no banner happens on the read side. That is what
makes `publish=False` on the Celery task a genuine dry run against a real pull
request.

Writes need the writable mount, which only `codebase-explorer` and `pr-replies`
have. `backend` and `celery-worker` mount `/workspace` read-only, so anything
calling `ensure_ready` runs on the `codebase` queue — except replies, which get
their own `reply` queue and their own worker. A reply is a chat message to the
person waiting for it, and a shared pool would deliver it after whatever
multi-minute review happened to be in flight.

### `GithubManager`

Everything GitHub for one project. Callers pass a project and get a repo that is
current, PR metadata, or a posted review — never a token, a URL, or a git
command.

```python
class GithubManager:
    def __init__(self, project: Project)

    def ensure_repo(self, path: Path) -> str        # clone or pull → head sha
    def pull_request(self, number: int)
    def pull_request_files(self, number: int)       # → anchor map
    def post_review(self, number, *, commit_id, body, event, comments)
```

`repository.py` holds the git half, with the defence-in-depth invocation the
current cloner already uses: hooks disabled, LFS smudge/clean filters neutered,
environment stripped. The repo is user-supplied, and both are RCE vectors
otherwise.

`pull_requests.py` holds the API half, including the fallback that reposts a
verdict as a plain `COMMENT` when GitHub refuses to let an identity approve or
request changes on its own PR. That downgrade is the *only* way a review lands
as a comment — a finished pass either requests changes or approves, because
"looked at it, no opinion" is the one thing a review is never, and anything
softer would leave GitHub disagreeing with the verdict the done gate reads.

`clients/github/GithubClient` stays underneath as the raw HTTP client; this is
the project-aware layer over it.

### `ClaudeCode`

The agent, run over a directory. Already built and working.

```python
class ClaudeCode:
    def ask(self, *, cwd: Path, prompt: str) -> str | None
    def ask_json(self, *, cwd: Path, prompt: str, schema: dict) -> Any | None
    def watch(self, *, cwd: Path, prompt: str) -> Iterator[dict]   # streaming
```

Returns `None` on failure rather than raising, so a caller can fall back instead
of surfacing a stack trace to someone mid-conversation.

`ask_json` passes a JSON schema the CLI enforces, so the answer is either the
right shape or nothing — never prose someone has to salvage. `watch` yields one
event per step (`tool`, `tool_result`, `text`, `text_delta`, `result`), ending in
a `done` event carrying what `ask` would have returned.

### `CodeReviewer`

A task's pull request, reviewed and published.

```python
class CodeReviewer:
    def __init__(self, task: Task)

    def review(self) -> FindingsResponse | None
    def publish(self, findings: FindingsResponse) -> None
```

`review()` resolves the project from the task, asks the sandbox for a ready
directory, builds the prompt, and runs the agent against the schema. The PR
number comes from `task.github_pr_number` — the only thing a review needs, and
already on the task.

Ticket context is a method here, not a class. It renders the ticket and sprint
into prompt lines; that is its entire job.

---

## Grounded canvases

`design_from_codebase` is `render_canvas` with the repository read first. Every
agent carries it beside `render_canvas`; it refuses itself without a connected
repo, and hands off the way `ask_codebase` does: a Celery task on the `codebase`
queue, a `CodebaseDesignThread` in the conversation from the first second,
progress lines while the sidecar reads, and the view as the ending.

The sidecar run is `watch` with `DesignPrompt` and `DesignResult`'s JSON
schema (`title`, `summary`, `html`, `width`, `reply`), billed under
`Spend.DESIGN`. The prompt carries the canvas sandbox rules from
`apps/ai/framework/canvas/contract.py`, the same text `render_canvas` shows the
chat model, because a document that breaks them renders blank rather than
erroring.

The result lands through `CanvasExtractor`, not around it: the same
`render_canvas` block a turn would have written, the document on a
`MessageCanvas` row, and filing against a sprint or task. Nothing on the client
changes. No `tool_result` row is written for the block: the thread opened before
the asking turn finished, so that turn's own reply sits between the block and
any result written later, and `OrphanToolRepair` already answers a canvas block
with "rendered, do not draw it again". Closing an in-place message now bumps the
history cache, so a turn serialised while it still read "working" does not
replay that line forever. A document `CanvasValidator` refuses gets one more run
with the reason in the prompt; a second refusal closes the thread saying so.

Decisions:

- Grounding at chat time is nobody's job any more. A plain `render_canvas`
  draws a generic mock and says so; a view that has to match the app is what
  the sidecar run is for. `FrontendBriefingSection` used to paste 900
  characters of the study's **Frontend** section into every chat turn to
  narrow that gap, and went with the study.
- No frontend is not a failure. The sidecar still draws and says in the reply
  what it based the view on.
- The sandbox forbids web fonts and libraries, so a grounded view reproduces the
  app in plain CSS with system fonts. It looks like the app; it is not the app.
- One canvas per turn. A grounded view is stamped with the asking run, so it
  counts as that turn's view exactly as a drawn one would; the reader's next
  message starts a new turn and a new view is allowed.
- A view can be changed rather than redrawn. Both drawing tools take `revises`,
  an id from `list_canvases`, and the result lands as the next version of that
  view: its own row, `version` one higher, filings moved across, listings
  showing only the latest, and the earlier card left in the thread as it was
  said. A stale id follows the lineage to its latest version; an unknown one
  draws a new view and tells the model why.

## The study, and why it went

`study/` read a repository once and wrote three and a half thousand characters
of prose about it, persisted against the commit it described. Three things read
that prose: the next-sprint proposal, the initial project plan, and a 900-char
**Frontend** excerpt on every chat turn.

Each was a second-hand answer to a question the reader could have asked
first-hand, and it went stale by construction — a briefing describes the commit
it was written at.

Worse, it was load-bearing where it had no business being. Building a sandbox
meant cloning *and* waiting for the description, with the description as the
completion criterion, so setup could not finish until a model finished writing.
`SprintPlanningDispatcher` then refused **all** planning until a `READY`
snapshot existed — including the path that reads the checkout itself and never
touched the prose.

| Removed | Replaced by |
|---|---|
| `study/` (`CodebaseStudy`, `StudyPrompt`, `FrontendBriefing`) | nothing — the code is read directly |
| `ProjectSandboxDev.study()` | `sync()`: clone, fetch, return HEAD |
| `ai.codebase_study.run` | `ai.sandbox_build.run` — mechanical, no model |
| the study's briefing in two planners | `SprintProposer`, one pass over the checkout |
| `FrontendBriefingSection` | `design_from_codebase`, which reads the real frontend |
| `LLMUsageKind.CODEBASE_STUDY`, 120/40 credits | — |
| the `READY`-snapshot dispatch guard | a repo-connected guard |

`ProjectCodebaseSnapshot` survives with its prose column dropped. It now says
what it always should have: whether the clone is on disk, at which commit, as
of when, and why not.

## Writing, and why it leaves

The sandbox reads. Implementation runs made it write as well, which took a lane
punched through three layers built to prevent exactly that: `WRITE_TOOLS` beside
the auto-approve list, a second system prompt, and a read-write volume for
`.worktrees` nested inside the read-only mount. `Repository` gained
`add_branch_worktree`, `stage_all`, `commit` and `push`. The two rules held,
because all four sit inside `github/`.

It works — a real ticket went branch to pull request in 570s — and it is the
wrong shape to grow into. One container holds every project's source and the
model credential. A run holds its project's checkout lock for the whole ten
minutes, so a second ticket on the same project dies rather than waits.
Worktrees pin three services to one node. None of that is a bug; it is a
read-oriented substrate carrying a write workload.

So the write half moves out, into a container per job, and this sandbox goes
back to what it is good at. Reads keep the warm checkout: they are safe
read-only, they benefit from the cache, and they carry none of the risk. See
`docs/ephemeral-run-sandbox.md`.

## What it replaces

| Removed | Lines | Why |
|---|---|---|
| `pr_review_v2` chunking machinery | ~1,400 | an agent that reads the repo does not batch a diff |
| `core/inference.py` | 319 | the CLI is the transport now |
| `reviewer/tools/` | ~200 | Read, Grep and Glob are native |
| most of `ReviewerConfig` | ~90 | batch sizes and token ceilings with nothing left to bound |
| `pr_ref.py` | ~120 | no merge base to reconstruct once clones are whole |
| `task_context.py` | 123 | a method, and it re-queried for a task we hold |
| 4× `CODEBASE_WORKSPACE` definitions | — | `ProjectSandboxDev.path` |

Moved across intact, because they were never about the context window: the
prior-review fetcher and composer, the incremental filter, the standstill note,
the task-thread mirror, the notifier, and the presence set. They live under
`review/prior/` and `review/delivery/` now, one class per file.

Rewritten rather than copied: `severity.py` (the ordering drives the verdict), a
slimmed findings model (the CLI validates the schema, so the defensive coercion
is dead weight), the anchor parser — which `github/anchors.py` already was, so
the old `DiffParser` went rather than being ported twice — and the review
builder.

The two transition gates were not reviewer code at all; they only lived in that
package. They are now `apps/github/services/code_review/gates/`, alongside
`ReviewTarget` and `ReviewDispatch` — the app-side half, which decides *whether*
to ask for a review and never runs one.

`RepoCloneService` **moves** rather than being copied — its git and credential
code becomes `github/repository.py`.

The models — `PullRequest`, `ReviewRound`, `ReviewComment` — live in
`apps/github/models/` and are not part of what is deprecated.

The reviewer is keyed on the **task**, never on a bare pull request number: it
judges a change against the ticket it was meant to deliver, so a pull request no
ticket owns cannot be reviewed. The endpoint and the webhook resolve to a task
and refuse when there is none.

---

## Constraints the spike established

Each of these is load-bearing and cost time to find out.

**Structured output is native.** `output_format={"type": "json_schema", ...}`
becomes `--json-schema` on the CLI and comes back on
`ResultMessage.structured_output`, validated before we see it.

**The agent cannot fetch, and should not be able to.** The sidecar carries no
GitHub credential and mounts every checkout read-only; `git fetch` fails with
`cannot open '.git/FETCH_HEAD': Read-only file system`. Its input is a repository
we do not control, which is why `GithubManager` does the fetching on the trusted
side rather than the agent doing it for itself.

It no longer reads and *nothing* else. A write run may change one throwaway
worktree, mounted read-write inside that read-only workspace. The checkouts are
still unwritable and the credential is still absent — see *Writing, and why it
leaves*.

**`dontAsk` denies by behaviour, not by name.** Read-only shell is auto-approved
(`git log`, `git diff`, `git show` all ran with `Bash` absent from
`allowed_tools`); mutating is denied (`touch`, `git init`, `git fetch`). Note
`allowed_tools` is an *auto-approve* list, not a gate — `tools=` is what removes
a tool.

**The clone shape is the whole constraint.** `--depth=1 --single-branch` is
enough to read a tree and fatal for review:

- with no merge base reachable, a diff against `HEAD` reported **589 files
  changed, 60,625 deletions** — every commit `main` gained since the fork,
  attributed to the PR. The real diff is **1 file, 132 insertions**.
- at `--depth=50`, `git log --all -S '<string>'` returned nothing at all. No
  error — silence, which reads as "this was never here before".

**Bounding the clone saves nothing here.** On a live apprentice repo, full
unshallow took `.git` from **4.8M to 4.8M**, 209 to 211 commits, in **2 seconds**.
Earlier numbers suggesting otherwise were measured against this monorepo (83M,
45 branches, `staging` 310 commits ahead) and are not representative of a student
project. So: clone whole, no depth knob by default.

**`git fetch --depth=1` shortens as readily as it deepens.** Changing only the
clone flags yields a deep clone that silently re-shallows on its next refresh.
Both call sites move together.

**Existing clones migrate in place.** They carry
`+refs/heads/main:refs/remotes/origin/main` from `--single-branch`, which no
fetch widens on its own. `git remote set-branches origin '*'` before the fetch
fixes them without a wipe — verified, 1 branch → 17.

---

## Build order

1. **`github/`** — move `RepoCloneService` in, drop the depth and single-branch
   flags from both clone and pull, add the `set-branches` migration.
   *Verify:* a clone refreshes and `git log --all -S` works from the sidecar.
2. **`developer.py`** — `ProjectSandboxDev`, and repoint the four
   `CODEBASE_WORKSPACE` definitions at it.
   *Verify:* `apps.ai` and `apps.projects` suites.
3. **`claude_code/`** — move the existing client across unchanged.
4. **`review/`** — copy the four slimmed files, write `CodeReviewer`, delete
   `pr_ref.py`.
   *Verify:* a real review on UPL-007, and that it now does cross-branch and
   history work the earlier run could not.
5. **`publisher.py`** — anchor map, `create_review`, persist a `ReviewRound`.
   *Verify:* against a scratch PR, not an apprentice's.
6. **Trigger** — a Celery task on the `codebase` queue.

---

## Open

**Cost.** $1.44 and ~200s per review at `CLAUDE_CODE_EFFORT_LEVEL=max`, which is
set container-wide and so applies to every call. The SDK takes `effort` per call,
so review could stay at max while `find()` runs cheap. Worth settling before this
runs on every apprentice PR.

**`things_to_learn`.** Adding it to `Finding` is free — we own the schema now,
and an apprentice audience is the point of the product.

It carries the technical *reason* the code is wrong, not the repair: the
mechanism at the level of the language, the framework or the database, with the
documentation linked inline as markdown. Prose rather than a structured list of
links, because what it has to deliver is an explanation and a link is only part
of one — a senior engineer does not hand you a bibliography, they tell you why
the thing is wrong and mention where to read more in the same breath. GitHub
renders markdown, so nothing needs modelling.

Withholding the fix is deliberate. The finding already says what is wrong and
how it fails; working out the repair from the reason is the part that teaches,
and an apprentice handed the patch learns to apply patches. The agent is also
told to write no link rather than guess an address — one that 404s costs more
than none, because it teaches them these are not worth clicking.

`severity` stays regardless: the verdict is derived from it.

**Findings that need a working copy.** The strongest finding in the local spike —
an environment variable name confirmed against `.env.local` — came from a
gitignored file. A clone has `.env.example` and nothing else, so that class of
finding degrades to "unverifiable" in the pipeline. Not a blocker; it is why a
local run will always read slightly better than a pipeline one.
