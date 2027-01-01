<p align="center">
  <img alt="" src="frontend/packages/ui-kit/src/brand/svg/studio-mark.svg" width="72" height="72">
</p>

<h1 align="center">Blacksmith Studio</h1>

<p align="center">
  <strong>The self-hosted, AI-native development environment for teams.</strong><br>
  Plan, build, review, document, deploy and secure your software in one place, with an AI agent working beside your
  team at every step. On your servers, with the model provider you choose.
</p>

<p align="center">
  <a href="https://theblacksmith.studio">Website</a> ·
  <a href="#self-host-it">Self-host</a> ·
  <a href="#develop-locally">Develop</a> ·
  <a href="docs/README.md">Docs</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="https://github.com/oluwatobimaxwell/blacksmith-studio/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/oluwatobimaxwell/blacksmith-studio/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/oluwatobimaxwell/blacksmith-studio/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/oluwatobimaxwell/blacksmith-studio"></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/studio-tickets.dark.webp">
  <img alt="The studio: a ticket's chat with the agent beside the project's work board" src="docs/images/studio-tickets.light.webp">
</picture>

## What Studio is

Coding agents work well for one person in one repository. Software is made by teams, and most of the work is around
the code: deciding what to build, writing it down, reviewing it, shipping it and keeping it safe.

Studio puts all of that in one workspace and gives the agent a place in each part of it. The same agent that writes a
change can plan the sprint, read the team's docs, draw the architecture on a whiteboard, check why a deploy failed and
fix a security finding. Your team stays in charge: the agent proposes, people decide, and nothing merges or ships
without a person.

You run it on your own servers, with your own model keys.

## Why teams choose it

- **One agent, every level of the work.** Planning, code, review, artifacts, infrastructure and security share one
  workspace, so the agent works with the whole picture rather than one file at a time.
- **Work that moves on its own.** With Flow, tickets go from Backlog to Done through stages, each with its own agent to
  plan, review, test and ship, while every ticket keeps a person who owns it.
- **Any model provider.** DeepSeek, Anthropic's Claude or OpenAI. Studio defaults to DeepSeek for its low price and its
  reliability on long agent runs, and you can switch with one setting.
- **Your servers, your data.** Self-hosted, with no telemetry and no licence check. Code, conversations and documents
  stay on your servers and in your own accounts, and you pay your model provider directly, with no markup.
- **Built to extend.** Connect tools over MCP, give the agent new skills and tools, and have it build apps your team
  uses inside Studio.

## What you can do

### Plan the work together

One board for the project's work, from Backlog through Plan, Specs, Build, Review, Test and Deploy to Done, with every
ticket owned by a person. What waits on you sits at the top, and each stage has a limit, so the team finishes work
before starting more. Prefer sprints? A project can plan in sprints instead.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/work-board.dark.webp">
  <img alt="The work board, with what waits on you above the stages" src="docs/images/work-board.light.webp">
</picture>

### Let the work move on its own

Turn a stage automatic and Flow hands each ticket that enters it to that stage's agent. A planner writes the intent
and the spec, a reviewer checks them and then the code, a tester runs the ticket's test cases on its preview, and a
releaser merges it once everything passes. Each ticket shows where it is and what each stage left.

While a stage's agent works, a box over the chat shows what it did, what it is on now and its task list. Pause it,
tell it something, or move the ticket on. If it gets stuck or the model provider fails, the ticket goes back to its
owner saying why, and Continue picks the work up where it stopped. More in [docs/flow-automation.md](docs/flow-automation.md).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/flow-ticket.dark.webp">
  <img alt="A ticket's stages, from Backlog to Done, beside what it does" src="docs/images/flow-ticket.light.webp">
</picture>

### Hand tickets to the agent

Open a ticket and talk to the agent in its chat. It works in a sandbox of its own: it reads the codebase, makes the
change, runs the tests and pushes a branch, showing every step as it goes and keeping a task list you can follow. Ask
it to plan first, explain the code or list what is unclear, with commands like `/plan`, `/explain` and `/questions`.
Each workspace sees its sandboxes as machines, and can free one that sits idle.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/codebase-studio.dark.webp">
  <img alt="A session with the agent, its task list, pull request and checks" src="docs/images/codebase-studio.light.webp">
</picture>

### Review every line before it merges

Read the change file by file, comment on a line and have the agent answer it. Test cases are written for the ticket and
run against the change, a preview environment shows it running, and the pull request merges only when a person says
so.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/changes.dark.webp">
  <img alt="Reviewing a change line by line" src="docs/images/changes.light.webp">
</picture>

### Keep what the work goes by, as artifacts

Docs, pages and whiteboards live beside the work. The agent reads them while it works and writes them too: how a
feature works, the decisions behind it, the architecture as a diagram. Comment on any part and the agent suggests the
change.

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/studio-artifacts.dark.webp">
        <img alt="A document the agent wrote" src="docs/images/studio-artifacts.light.webp">
      </picture>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/whiteboard.dark.webp">
        <img alt="A whiteboard the agent drew" src="docs/images/whiteboard.light.webp">
      </picture>
    </td>
  </tr>
</table>

### Build the apps your team needs

Ask the agent for a tool, and it builds a Studio app: screens made with Studio's UI kit, and a backend if it needs one,
with an SDK to read the project's data and send email in Studio's template. An app opens as a tab beside the
chat, keeps its own icon, and goes to the whole workspace once you publish it. More in [docs/app-builder.md](docs/app-builder.md).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/studio-apps.dark.webp">
  <img alt="The project's apps" src="docs/images/studio-apps.light.webp">
</picture>

### Run your infrastructure

Environments, services, variables and deploys on your own servers, connected through a small runner. Deploy on every
merge. The agent reads deploy logs and service health, finds why a deploy failed and proposes the fix, which a person
confirms before anything changes.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/studio-infrastructures.dark.webp">
  <img alt="An environment's services and deploys" src="docs/images/studio-infrastructures.light.webp">
</picture>

### Find security problems before anyone else does

Scans for vulnerable dependencies, leaked secrets and risky infrastructure, on a schedule and on demand. Each finding
says where it is and how serious it is. The agent triages them, fixes them in a session, or turns them into tickets.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/security-threats.dark.webp">
  <img alt="The security center" src="docs/images/security-threats.light.webp">
</picture>

## Models

Studio's agents run on the provider you choose. Set it once for the instance.

| Work | Providers | Default |
|---|---|---|
| Chat, planning and the agents' reasoning | DeepSeek, Anthropic, OpenAI | DeepSeek |
| Writing code | DeepSeek (through its Anthropic-compatible API) or Anthropic's Claude | DeepSeek |
| Search across the workspace | Runs locally (FastEmbed), no key needed | Local |

## Your data stays yours

- **Self-hosted.** Studio runs on your machine or your cloud account. Use its own PostgreSQL or yours.
- **Nothing phones home.** No telemetry and no licence check.
- **Your keys.** Model providers, storage, email and GitHub are your own accounts, paid directly.
- **Sandboxed agents.** Each agent run works in its own container, and its network traffic goes through an egress proxy
  you control.

## Extend it

- **Connectors.** Plug MCP servers (Sentry, Notion, Context7 and others) into a project, and choose which of their tools
  the agent may use.
- **Skills.** The agent's commands, such as `/code-review`, `/fix-preview` and `/triage-threats`, are skills: plain
  instructions, one folder each, in `backend/services/claude_code/plugin/skills`.
- **Agent tools.** The agent's tools are grouped by capability (planning, code, writing, infrastructure, security,
  GitHub) and register themselves, in `backend/studio/agent/tools`. A new tool is one class.
- **Apps.** Screens and backends built on Studio's SDK and UI kit, made by the agent in a chat or from your terminal
  with the apps CLI. See [docs/apps-framework.md](docs/apps-framework.md).
- **Your own product on top.** Studio's backend loads extra Django apps and settings, and its image takes your code as
  an overlay at build time, so a product can build on Studio without forking it.

More in [docs/extending.md](docs/extending.md).

## Self-host it

On a Linux server with Docker 24 or newer:

```bash
curl -fsSL https://get.theblacksmith.studio | bash
```

The installer checks the server, asks for a domain and a database, writes `/opt/blacksmith-studio/.env` with
generated secrets and starts Studio. It prints the address and a setup code. The setup page in the browser does the
rest and checks each part of the instance as you go.

| You need | |
|---|---|
| A Linux machine | x86-64 or ARM64, 4 vCPU, 8 GB of memory, 25 GB of disk |
| A model key | DeepSeek by default, or Anthropic or OpenAI |
| A storage bucket | Any S3-compatible bucket: Amazon S3, Cloudflare R2, MinIO |
| A Firebase project (optional) | For Google and GitHub sign-in. Without one, Studio keeps its own accounts |
| Email | Any SMTP server |
| GitHub | An account or organisation. Setup creates the GitHub App for you |
| A domain (optional) | For HTTPS, with certificates made for you |

Upgrade with `./upgrade.sh` and back up with `./backup.sh`, both in `/opt/blacksmith-studio`. The full guide, with every
setting, is [docs/self-hosting.md](docs/self-hosting.md); the files are in [`infra/self-host`](infra/self-host).

## Develop locally

You need Docker, Node 22 and Yarn 1.

```bash
cp infra/.env.example infra/.env                              # then add your keys
cp frontend/apps/team/.env.example frontend/apps/team/.env    # then add your Firebase web config
docker compose -f infra/docker-compose.yml up -d              # the backend, its workers, Postgres and Redis
cd frontend && yarn install && yarn dev:team                  # the team app at http://localhost:5176
```

The backend listens on `http://localhost:8011` and migrates on start.

```bash
docker compose -f infra/docker-compose.yml exec backend python manage.py test   # backend tests
cd frontend && yarn test && yarn typecheck                                      # frontend tests and types
```

## How it is built

| Folder | What is in it |
|---|---|
| [`backend/`](backend) | The Django server: its apps in `apps/`, the agent in `studio/`, and the images it runs in `services/` (the sandbox launcher, the coding agent, the security scanner, the renderer and the server runner) |
| [`frontend/`](frontend) | The team app (`apps/team`) and the shared packages: the UI kit, auth, the API client, the whiteboard |
| [`infra/`](infra) | Local development (`docker-compose.yml`), the self-hosted install (`self-host/`), the sandbox egress proxy and preview nodes |

Django, Django REST Framework, Channels and Celery on PostgreSQL with pgvector and Redis. React, TypeScript and Vite on
the front.

More in [docs/architecture.md](docs/architecture.md).

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. To report a security problem,
follow [SECURITY.md](SECURITY.md) rather than opening an issue.

## Licence

Studio is source available under the [Functional Source License, version 1.1, ALv2 Future License](LICENSE.md)
(SPDX: `FSL-1.1-ALv2`). Read more about the FSL at [fsl.software](https://fsl.software).

- **You may** use it, change it and self-host it, for your own team or inside your company, and for education,
  research and professional services to your clients.
- **You may not** offer it, or something built from it, as a commercial product or service that competes with Studio.
- **Each release becomes Apache 2.0** two years after it ships, with no restrictions.

"Blacksmith Studio" and its logo are not covered by the licence. Contributions need the [CLA](CLA.md).
