# Studio website screenshots

**Status:** captured 1–21, 23 (also stands for 22), 24–45 (45 a mock); #9 shows the drawing editor over the snip (11 is two files: 11a settings, 11b skills) · **Site:** `frontend/apps/studio-website` (branch `feat/studio-website`) · **Videos:** a second pass, after these

Every picture on the Studio website is a placeholder today (`MediaPlaceholder`), each saying what it will show. This is the list of screenshots that replace them, and how each is made.

## How a screenshot is made

- **Mounted in the probe, not the live app.** A temporary `probe.html` entry in the team app (`frontend/apps/team`) mounts the real component with enriched fixture data: no router, no sign-in. Deleted once the shots are taken. See the probe note in memory.
- **One demo story for every shot.** One believable product team: 4–5 named people paired with the AI teammates, a sprint mid-flight, tickets in every state, real-looking code, diffs, checks and logs. The same names and project everywhere.
- **Every shot in light and dark.** The probe takes the colour mode from its address (`probe.html?shot=NN&mode=light` or `&mode=dark`) and forces it, so both are the same fixtures in the same state. Nothing is shot in one mode only.
- **Captured by Playwright** at 1440×900 and 2× pixel density: 2880×1800 PNG masters (`npm run shots`), then a WebP of each, 1920 wide, for the site (`npm run shots:webp`, encoded by the same Chrome).
- **Named in pairs:** `NN-slug.light.png` and `NN-slug.dark.png` (`01-sprint-document.dark.png`), kept in `frontend/apps/studio-website/captures/shots/`, which git ignores; the WebPs the site serves are in `public/shots/`. The site is dark today and shows the dark one; the light set is there for a light theme and for anywhere else a shot is used.
- **Placed by data.** Each shot is named once in `data/media/shots.ts` (`Shot`), and a picture's `media` names its shot in `data/features/features.ts` or `data/features/pages/*.ts`. `MediaWindow` draws the dark WebP in the app window; a picture with no shot keeps its placeholder.

## The list

45 unique screenshots, 90 files with both modes: 44 from the probe (one of them a mock), 1 that cannot be (at the end). The 15 placeholders marked as videos are left for the recording pass.

### Plan

| # | Screenshot | Mounted from the app |
|---|---|---|
| 1 | A sprint being written: goal, brief, tickets in order with who each is for (also home) | `SprintDocument` |
| 2 | The sprints page: a draft above the running sprints | Sprints page: drafts and sprints table |
| 3 | The backlog with Maya's chat beside it | Backlog page and studio panel |
| 4 | The board mid-sprint: a column per stage, each ticket with a person and a teammate (also home) | Kanban view |
| 5 | The board narrowed to one person's work, the blocked count lit | Kanban with the assignee filter |
| 6 | The sprint overview: burn-up, needs attention, workload | `SprintDashboard` |

### Build

| # | Screenshot | Mounted from the app |
|---|---|---|
| 7 | The side panel on a command's live output, beside the conversation | Studio conversation and side panel |
| 8 | A question card: three options with code, one recommended | `ChooseAnswer` card |
| 9 | A snipped part of the page with an arrow drawn on it, above the message box | Composer with a design-note chip |
| 10 | Everyone on the ticket, one with a live dot, and what each is doing | `TicketPeopleButton` and its modal |
| 11 | The studio settings: three working styles, and the skills after `/` | `StudioSettingsModal` and `SkillPicker` |
| 12 | The Changes page: files down the left, "3 of 8 viewed", a diff | `ChangesView` |
| 13 | One turn picked: what was asked above its diff, and Undo | `TurnBanner` over the diff |
| 14 | A comment under its lines, and the Review tab listing open ones (also home) | `CodeNoteThread` and `CodeReviewPanel` |
| 15 | The code review stage with Lars's notes, the teammate acting on them | `CodeReviewCard` and conversation |
| 16 | Farah's test cases in the conversation (also home) | Test cases chat card |
| 17 | A case marked failed with a note and a screenshot, beside the progress | `QaCaseDetail` and checklist |
| 18 | An element picked on the page, a note being written over the frame (also home) | Design view in Pick mode, and the note |
| 19 | The Notes tab: a fix to confirm, two open notes | Design notes panel |
| 20 | The design review stage: Approve, or Ask for changes | Design review stage |
| 21 | Checks on a ticket: most passed, one failed, Fix beside them | `PrChecksPill` and failing checks |
| 22 | The pull request: every check passed, and Merge (Tickets and Pull requests) | `PrStatusBlock` and `PrMergeActions` |
| 23 | A ticket's page: its next step, and its stages down the side (also home) | the ticket page |
| 24 | The codebase studio's chats, one open with its branch and pull request (also home) | Project studio |
| 25 | The studio's Code tab: the files, one open with its changed lines marked | `CodeView` |
| 26 | The Code tab's search: matching lines by file, one opened | `SearchResults` |

### Ship

| # | Screenshot | Mounted from the app |
|---|---|---|
| 27 | Environments: production, staging, two feature branches | Infrastructures, environment rows |
| 28 | An infrastructure of three servers, with each one's readings | Environment servers card |
| 29 | Production's settings: replicas, limits, rolling updates | Target overrides form |
| 30 | An environment's variables in layers, one referring to a port | Variable set tab |
| 31 | Infrastructures with Yusuf beside it, asking to run a command | Infrastructures, DevOps panel, server-command card |
| 32 | A finding opened: the advisory, where it is used, how serious | `FixDetail` drawer |
| 33 | The security settings: scan on every push, and nightly | Project settings, Security |
| 34 | The threats beside the radar, three picked, Write fix ticket (also home) | `ThreatsPanel` and selection bar |

### Workspace

| # | Screenshot | Mounted from the app |
|---|---|---|
| 35 | A project's overview: what needs you, what changed (also home) | Project home: need list, since last look, team |
| 36 | The delivery scorecard, and velocity per sprint | `DeliverySection` |
| 37 | Pull requests by step, above the environment tiles | `PullRequestSection` and `EnvironmentTile` |
| 38 | The workspace overview: how work stands, what needs you, its projects | Workspace `OverviewSection` |
| 39 | The workspace's budgets: each cap with how much of it is used | Budgets list |
| 40 | Adding a connector: the services, Linear picked, its key pasted | Workspace connectors dialog |
| 41 | A project's connectors: on, a shared key labelled, one waiting to sign in (also home) | Project settings, Connectors |
| 42 | The team page: people, then AI teammates by sub-team, one open | Teammates page and agent panel |
| 43 | A ticket's teammate picker | `TeammatePicker` |

### Not from the probe

| # | Screenshot | Why |
|---|---|---|
| 44 | The pull request, under the person's name, with the teammate's description | Decided: our own pull request summary card from the conversation, from the probe, not GitHub's page |
| 45 | The setup page's system check (self-host) | A mock in the probe (`/probe/instance-setup`), drawn from docs/studio-setup-wizard.md: the wizard is not built. Replace it with the real page once it is |
| 46 | A chat with a sprint's board beside it (The studio) | `studio/session-reminders/tickets`, both lists folded |
| 47 | An artifact beside the chat that wrote it (Artifacts) | `studio/session-webhooks/artifacts`, both lists folded |
| 48 | Infrastructures beside a chat (The studio) | `studio/session-webhooks/infrastructures`, both lists folded |
| 49 | A project's artifacts (Artifacts) | `docs` |
| 51 | An artifact and log lines handed to a chat (The studio, Artifacts) | `studio/session-webhooks` |
| 52 | The reviewer's notes in the change, and the agent acting on them (Code review) | `studio/session-stripe-link/changes` |
| 53 | A whiteboard open in a studio tab, centred (Artifacts) | `studio/session-webhooks/artifacts`, open the payment flow board |
| 54 | A doc's comment thread, the agent's reply and its suggested change in the text (home, Artifacts) | `studio/session-webhooks/artifacts`, open the payments doc, Comments panel |
| 55 | A doc while the agent writes it: green frame, Following Agent and Stop (Artifacts) | `studio/session-webhooks/artifacts`, open Reminder schedule |
| 56 | A page at phone width (Artifacts) | `studio/session-webhooks/artifacts`, open the invoice page, Screen: Phone |
| 57 | The new-tab view beside a chat (Artifacts) | `studio/session-webhooks/artifacts`, close the tab, then Show the tabs |

## Videos

Recorded from the probe with a **scene**: `probe.html?scene=<name>` serves the scene's data and answers the app's own actions (a message sent, a scan started) by pushing the events the server would, over an in-page stand-in for the realtime socket (`src/probe/realtime/`, `src/probe/scenes/`). `npm run videos` (`scripts/record-videos.mjs`) plays each one, keeps Chrome's screencast frames and has ffmpeg make an H.264 MP4, 1920 wide, light and dark, into `public/videos/`. Named once in `data/media/videos.ts` (`Video`); a picture's `media.video` plays it, silent and looped.

| Id | Recording | Placed on | Status |
|---|---|---|---|
| v01 | Daniel asks Tunde for the reminder schedule; Tunde works it live, the tests stream to "46 passed" | Home (Tickets) and the Tickets page | recorded |
| v02 | LDG-106's page in the design frame, desktop to tablet to phone | Design review | recorded |
| v03 | A scan sweeping, two new threats appearing, the Stripe key opened | Security | recorded |
| v04 | A new chat with Maya: Django 5.1, then pull request #216 | Codebase | recorded |
| v05 | Tunde reading the failing webhook in Sentry, the calls with Sentry's logo | Connectors | recorded |
| v06 | Production's environments, then Deploy: its stages, and live | Home (Deploys) | recorded |
| v07 | LDG-106's branch deployed from its Preview, staging's data copied, then its page in the design frame at its own address | Deploys | recorded |
| v08 | A deploy's build log streaming to live, then the services' own logs (no terminal: it needs a shell over its own socket) | Deploys | recorded |
| v09 | Two threats dragged onto Aleks's chat, both fixed on a branch, pull request #217 opened | Security | recorded |
| v10 | Amara asks Adaeze for two more tickets; she writes them into Sprint 8's plan from the chat | Sprints | recorded |
| v11 | The security center scans this morning's push and finds the Stripe key and the raw SQL; Amara drags both onto Aleks, who fixes them and opens pull request #217 | Home (security) | recorded |
| v12 | Sofia picks the By how late card on LDG-106's page and asks for a bar chart of who owes most; the note joins the others and is opened | Home (Design review) | recorded |
| v13 | LDG-106's deploy failed: Sofia picks the log lines that say why and sends them to the agent, who fixes the code and deploys again until it is live | Deploys | recorded |

## Decided

- **The demo product:** "Ledger", an invoicing app with a React frontend and a Django API. Its team: Amara, Daniel, Sofia, Kenji and Ines, each paired with the AI teammates; Adaeze is the EM.
- **#44:** our own pull request card, so it comes from the probe too.
- **#45:** a probe-only mock of the wizard's system check (`src/probe/instance-setup/`), until the wizard is built.
