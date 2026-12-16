# Blacksmith Studio

**An AI-native software development environment for teams.**

Website: theblacksmith.studio · From the makers of Blacksmith Experience

## What it is

Blacksmith Studio is where a software team plans its work and then directs AI teammates who build it. The AI
teammates write the code, test it, review it, open pull requests and deploy. People decide what gets built and approve
every merge.

It is made for a team of many people, not one person with an assistant. Several people plan sprints together, see who
is on what, and each person works alongside AI teammates. A team gets the output of a much larger team without giving
up control of its code.

## Who it is for

- Software teams and companies that want to ship more with the people they have.
- Engineering managers and tech leads who want planning, building, review and deploys in one place.
- Teams that want to keep their code and data on their own servers.

## The AI teammates

Every project starts with a full team. Each teammate has a name, a role and a portrait, and can be given work, asked
questions in chat, or called by voice.

| Teammate | Role |
|---|---|
| Adaeze | Engineering Manager |
| Maya | Tech Lead |
| Lars | Staff Engineer |
| Tunde | Senior Backend Engineer |
| Ravi | Senior Frontend Engineer |
| Rosa | Senior Database Engineer |
| Naledi | Product Manager |
| Mei | Product Designer |
| Farah | QA Engineer |
| Yusuf | Platform Engineer |
| Aleks | Security Engineer |

## How work flows

```
Plan → Build → Review → QA → Design review → Merge → Deploy
```

### 1. Plan the sprint

The sprint studio is one page per draft sprint, where the team plans with Adaeze, the engineering manager.

- **Collect.** The team adds notes: ideas, bugs, links, or notes captured earlier in the project.
- **Set the goal.** The team writes a rough goal, and Adaeze can sharpen it and add a line that says what success
  looks like.
- **Break it down.** Adaeze suggests tickets from the goal and the notes. The team accepts, edits or drops each one,
  or writes its own.
- **Order the work.** Adaeze suggests which tickets depend on which, with a reason for each.
- **Check it.** Adaeze reviews the plan: does every ticket serve the goal, does it fit the people and the two weeks,
  is anything missing. She reports what she finds and changes nothing.
- **Commit.** The team commits the sprint and the tickets move to To do.

Everything can be done with the buttons or by talking to Adaeze in the chat beside the plan.

### 2. Build

Each ticket gets its own branch, its own machine and an AI teammate. The ticket studio is a chat with that teammate:
the owner talks the work through, and each turn is pushed to the ticket's branch. The owner can watch the changes
land, see what changed after review, and undo any turn.

### 3. Review

An AI reviewer checks the code. When it asks for changes, the teammate fixes them and the change is reviewed again.
A project can also require a person to review.

### 4. QA

When QA is on, Farah, the QA engineer, reads the ticket and its change and writes test cases: the steps and the
expected result. The owner can add cases of their own.

- Each case is marked passed or failed, and a failed case takes a short note. Screenshots or recordings can be added.
- The ticket cannot be accepted until every case has passed.
- Sending a ticket back fills in the failed cases, and the fixes go through review and QA again.
- The pull request carries a "Blacksmith QA" status, so GitHub blocks the merge until QA has passed.

### 5. Design review

For tickets that change how something looks, a person checks the result and approves it or asks for changes, with a
note and screenshots. Projects turn it on in their work settings.

### 6. Merge

The teammate opens the pull request and fixes failing checks. The ticket shows the pull request's state, whether it
can merge, and every CI check as it runs. Nothing merges without a person approving the ticket. A project can choose
to merge on its own once the work is accepted, the pull request merges cleanly and every check has passed.

### 7. Deploy

Yusuf, the platform engineer, sets up deploys with the team.

- Link your own servers once with the runner, a small program on each server.
- Deploy from the Deploy button, or on every merge.
- Production, staging and feature environments can each deploy to their own infrastructure.
- An infrastructure is one server or several. With several, Blacksmith Studio runs Docker Swarm for you, including
  managers and a main server that can be handed over. Nobody types Swarm commands.
- Deploy logs, terminals and checks are in the app.

## More ways to work

- **Codebase studio.** For a quick change with no ticket, ask Maya, the tech lead, to change the code. Every chat
  gets its own branch and pull request, and keeps a history you can reopen.
- **Voice calls.** Call any teammate to talk a problem through, the way you would with a colleague.
- **Project docs and notes.** Write and keep the project's documents and notes beside the work.
- **Codebase explorer.** Everyone on the project can read the code from the app.
- **Live updates.** Boards, tickets, calls, deploys and notifications update as they change, for everyone at once.
- **Search.** Find projects, tickets and docs from anywhere.

## Teams and permissions

- A workspace holds a team's projects, members and servers.
- People are invited by email, or by a link when the install has no email server.
- Project managers and admins control settings, the codebase studio and deploys. Other members see what their role
  allows.
- AI usage is recorded per person and per project.

## What a team connects

| In | Out |
|---|---|
| Code: GitHub | Branches |
| AI key: Anthropic or DeepSeek | Pull requests |
| Server: Linux with Docker | Deploys |
| Email: any SMTP server (optional) | |

## Editions

| | Self-hosted | Cloud | Desktop |
|---|---|---|---|
| Price | Free | Paid plans | To be decided |
| Servers | Yours | Ours | Your machine |
| AI keys | Yours, billed by your provider | Ours | To be decided |
| Status | Available | Later | Later |

### Self-hosted

The launch edition. One install command, then a setup page in the browser.

```bash
curl -fsSL https://get.theblacksmith.studio | bash
```

**You need:**

- A Linux server with 4 CPUs, 8 GB of memory and 25 GB free. The installer puts Docker (24 or newer) on it if it is
  missing.
- A DeepSeek key. It runs chat, planning and the agent's coding. Anthropic and OpenAI keys are optional; without an
  OpenAI key there are no voice calls.
- A GitHub account or organisation.
- A Firebase project of your own, for sign-in with email and password.
- An SMTP server, preset for Amazon SES. It is required: invitations and password resets go by email.
- An S3-compatible bucket (Amazon S3, Cloudflare R2, MinIO and the like) for uploads.
- Optional: a domain, for HTTPS with certificates made for you. Without one it runs on HTTP.
- Optional: your own PostgreSQL 15+ with pgvector, in place of the one Studio runs. Optional: Sentry for error reports.

**Install, then set up in the browser.** The installer checks the server, asks for a domain and a database, and ends
by printing the address and a setup code. Whoever opens the address needs that code to claim the instance. The setup
page checks the running instance (database, queues, storage, sandboxes) and walks through the site address, file
storage, sign-in, the owner account, the AI key, GitHub (GitHub creates the app for you, with no keys copied by hand),
email, error reports and the first workspace, then shows it all to confirm before **Finish setup**. Each step saves as
it goes, so setup can stop and pick up later.

**Our promises:**

- **Your keys, no markup.** You pay your AI provider directly. The workspace's AI account page shows the DeepSeek
  balance.
- **Nothing phones home.** No telemetry, no tracking and no licence check. Code and data stay on your server and your
  bucket. The only thing that leaves is what the agent sends to the AI provider you chose.
- **Invitation only.** Nobody can make an account without an invitation to a workspace.
- **Source available.** Free to use, change and run for your team. You can't resell it as a hosted service. Each
  release becomes Apache 2.0 two years after it ships (FSL-1.1-Apache-2.0).
- **Upgrades in one command.** `./upgrade.sh` (or `./upgrade.sh v0.1.6` for a given release) fetches the release's
  files and images and restarts. The database updates itself when the new version starts.
- **Backups you control.** `./backup.sh` saves the database, when it is Studio's own, and the `.env` that holds the
  key to every saved secret. Your own database and your bucket are backed up where they live.

**Not in the self-hosted edition yet:** preview environments, Google or GitHub sign-in, and running across more than
one server for the app itself.

### Cloud

We run it for you. Not open yet: join early access on the website and pick Cloud to hear when it opens.

### Desktop

A desktop app is planned.

## Common questions

**Is it free?** Yes, when you run it on your own server. You pay your AI provider directly.

**Can anything merge without me?** No. The teammate opens the pull request and fixes failing checks, but a person
approves every merge.

**Where does my code live?** In your own GitHub and on your own server.

**Is there a hosted version?** Not yet. It comes later.

## Status

As of 15 December 2026:

- **Built:** the team app with sprint planning, the studio (one screen for code chats and plain chats, with Tickets,
  Artifacts, Code, Security and Infrastructures tabs), review, QA, design review, voice calls, the security center,
  connectors, docs, pages and whiteboards the agent writes and edits, deploys to linked servers and multi-server
  infrastructures, live updates, and team roles (Owner, Admin, Billing, Member; see `docs/team-people-roles.md`).
- **Shipped, self-hosted:** the installer, the setup page, `upgrade.sh` and `backup.sh` in `infra/self-host/`. Each
  `v*.*.*` tag publishes the images to ghcr.io for x86-64 and ARM64, tagged with the version and `stable`; the latest
  is v0.1.6 (15 December), which adds the renderer so the agent can edit whiteboards. Studio builds and ships without
  Blacksmith Experience's code.
- **Built:** the website at theblacksmith.studio, with its blog and early access signup. It serves the installer at
  get.theblacksmith.studio.
- **Planned:** automatic merging (today a person, or the agent when asked, merges once every check, the review and
  GitHub allow it), the cloud edition and the desktop app.
- **Naming:** the team app is branded Blacksmith Studio (`frontend/apps/team/src/shared/brand.ts`); its folder and
  some code still say "team".
