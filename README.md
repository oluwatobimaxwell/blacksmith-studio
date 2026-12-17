<p align="center">
  <img alt="" src="frontend/packages/ui-kit/src/brand/svg/studio-mark.svg" width="72" height="72">
</p>

<h1 align="center">Blacksmith Studio</h1>

<p align="center">
  <strong>An AI-native software development environment for teams.</strong><br>
  Plan the work with your team, then hand tickets to an agent that writes the code, tests it and opens the pull request.
</p>

<p align="center">
  <a href="https://theblacksmith.studio">Website</a> ·
  <a href="#self-host-it">Self-host</a> ·
  <a href="#develop-locally">Develop</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="https://github.com/oluwatobimaxwell/blacksmith-studio/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/oluwatobimaxwell/blacksmith-studio/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/oluwatobimaxwell/blacksmith-studio/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/oluwatobimaxwell/blacksmith-studio"></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/46-studio-tickets.dark.webp">
  <img alt="The studio: a chat with the agent beside the sprint's tickets" src="docs/images/46-studio-tickets.light.webp">
</picture>

## What it does

- **Plan together.** Backlog, sprints and a board, with every ticket owned by a person.
- **Hand a ticket to the agent.** It works in its own sandbox: reads the code, makes the change, runs the tests and
  pushes a branch. You talk to it in the ticket's chat while it works.
- **Review before anything merges.** Read the change line by line, leave comments, and see it running in a preview
  environment. Nothing merges without a person.
- **Test it.** Test cases are written for each ticket and run against the change.
- **Deploy to your own servers.** Environments, variables and deploys on every merge.
- **Find security problems early.** Scans for vulnerable dependencies, leaked secrets and risky infrastructure, and
  turns a finding into a ticket.
- **Keep what the work goes by.** Docs, pages and whiteboards the agent reads as it works.
- **Connect your tools.** GitHub, plus MCP connectors.

<table>
  <tr>
    <td width="33%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/04-sprint-board.dark.webp">
        <img alt="The sprint board" src="docs/images/04-sprint-board.light.webp">
      </picture>
      <p align="center">The sprint board</p>
    </td>
    <td width="33%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/12-changes.dark.webp">
        <img alt="Reviewing a change" src="docs/images/12-changes.light.webp">
      </picture>
      <p align="center">Reviewing a change</p>
    </td>
    <td width="33%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/images/34-security-threats.dark.webp">
        <img alt="The security center" src="docs/images/34-security-threats.light.webp">
      </picture>
      <p align="center">The security center</p>
    </td>
  </tr>
</table>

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
| A DeepSeek key | Runs chat, planning and the agent's coding. Or an Anthropic key, for coding on Claude |
| A storage bucket | Any S3-compatible bucket: Amazon S3, Cloudflare R2, MinIO |
| A Firebase project | For signing in |
| Email | Any SMTP server |
| GitHub | An account or organisation. Setup creates the GitHub App for you |
| A domain (optional) | For HTTPS, with certificates made for you |

No telemetry and no licence check: your code and data stay on your server and in your own accounts. Upgrade with
`./upgrade.sh` and back up with `./backup.sh`, both in `/opt/blacksmith-studio`. The files are in
[`infra/self-host`](infra/self-host).

## Develop locally

You need Docker, Node 22 and Yarn 1.

```bash
cp infra/.env.example infra/.env                              # then add your keys
cp frontend/apps/team/.env.example frontend/apps/team/.env    # then add your Firebase web config
docker compose -f infra/docker-compose.yml up -d              # the backend, its workers, Postgres and Redis
cd frontend && yarn install && yarn dev:team                  # the team app at http://localhost:5176
```

The backend listens on `http://localhost:8011` and migrates on start.

### Run the tests

```bash
docker compose -f infra/docker-compose.yml exec backend python manage.py test   # backend
cd frontend && yarn test && yarn typecheck                                      # frontend
```

## How it is built

| Folder | What is in it |
|---|---|
| [`backend/`](backend) | The Django server. Its apps are in `apps/`, the agent in `studio/`, and the images it runs in `services/`: the sandbox launcher, the coding agent, the security scanner, the renderer and the machine runner |
| [`frontend/`](frontend) | The team app (`apps/team`) and the shared packages: the UI kit, auth, the API client, the whiteboard |
| [`infra/`](infra) | Local development (`docker-compose.yml`), the self-hosted install (`self-host/`), the sandbox egress proxy and preview nodes |

Django and Django REST Framework, Channels and Celery on PostgreSQL and Redis. React, TypeScript and Vite on the front.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. To report a security problem,
follow [SECURITY.md](SECURITY.md) rather than opening an issue.

## Licence

The licence is being chosen ahead of the first public release.
