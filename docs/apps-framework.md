# Apps framework

**Status:** planned, not built · **Builds on:** the studio's tabs (`features/studio/screen/utils/studio-pages.ts`), artifact
types (`DocumentFormat`, `artifact-mark.ts`), the agent's tools (`backend/studio/agent/tools`), connectors
(`backend/apps/connectors`) and workspace capabilities (`backend/utils/capabilities`)

Developers extend Blacksmith Studio with apps that other teams install. Every tab Studio has today (Tickets, Artifacts,
Code, Changes, Test cases, Reviews, Security, Previews, Infrastructures, Go live) is a first-party app built on the same
framework, so the framework is one registry that Studio's own features and outside apps all add to. A workspace's owners
and admins install an app and choose the projects it is on for.

The design follows how established platforms do this, and every decision below names the ones it follows (sources at
the end): GitHub Apps and Slack for installing and approving, Atlassian Forge for the manifest, permissions, hosting and
versions, VS Code, Grafana and Backstage for built-ins on the same registry, MCP Apps and ChatGPT apps for running app
screens and tools, Figma and Google's guidance for isolation, and the Chrome, VS Code and Atlassian marketplaces for
review and enforcement.

Payment and developer earnings are out of scope for now.

## Words

- **App group:** a tab in the studio, with its own pane, its place in the launcher and the `+` menu. Artifacts,
  Tickets and Security are app groups.
- **App:** one kind of thing inside a group. Each artifact type (Doc, Sheet, Slides, Whiteboard and the rest) is an app
  in the Artifacts group. A new app that names no group starts its own group, as that group's default app.
- **Built-in app:** an app that ships with Studio. **Outside app:** one a developer publishes.
- **Installation:** one app installed in one workspace, with its granted permissions and its projects.
- **Bundle:** an app version's code as uploaded: its screens (`ui/`), its backend (`server/`) and its manifest.

## Decisions

### What an app is

- **Built-ins are apps.** Every built-in tab is declared with the same manifest format as an outside app and goes
  through the same registry; only how its screen runs differs. A built-in that needs something outside apps cannot have
  is marked with an explicit `builtIn` flag on that part, so every privilege is visible. *(VS Code ships git, markdown and
  typescript as built-in extensions on the public API; Grafana marks core plugins `builtIn`; Backstage builds its own nav
  as extensions.)*
- **Two levels, groups and apps.** A group says which kinds of app it takes (Artifacts takes artifact types). An outside
  app adds to an existing group only where that group takes apps of its kind; otherwise it starts its own group.
  *(Backstage: extensions attach to a named input of another extension.)*
- **What an app can add:**
  - **A tab** (as a group): its pane, its launcher entry and `+` menu row, a badge count.
  - **An artifact type:** an editor and a viewer. Studio stores the content.
  - **Agent tools:** tools the studio agent can call, through an MCP server.
  - **Composer cards and pickers:** items its tab puts in a message, and a `+` menu picker.
- **Declared, not loaded.** Launcher entries, `+` menu rows, tab labels, composer card marks and agent tool lists are
  data in the manifest that Studio draws itself, before any app code runs. Only a tab's body and an artifact type's
  editor and viewer run the app's code. *(VS Code contribution points and implicit activation; Grafana's `extensions`
  allowlist.)*
- **What stays core:** the chat, the composer, the agent, sessions, the tab bar and launcher, the AI gateway and
  permissions. Apps add to these and cannot replace them.

### The manifest

One file, versioned with the app. Illustrative:

```json
{
  "id": "acme.roadmap",
  "version": "1.4.0",
  "studioApi": "2027-01",
  "name": "Roadmap",
  "group": { "label": "Roadmap", "hint": "The quarter's plan, by team", "section": "Work", "icon": "map" },
  "shows": { "in": ["chat", "session"], "repeats": true },
  "calls": ["chat"],
  "server": { "runtime": "node22", "entry": "server/index.js" },
  "adds": {
    "tab": { "route": "/" },
    "artifactTypes": [{ "key": "roadmap", "label": "Roadmap", "plural": "Roadmaps", "icon": "map", "schema": 2,
      "editor": "ui/editor.html", "viewer": "ui/viewer.html" }],
    "tools": [{ "name": "move_to_quarter", "description": "Moves tickets onto a quarter of the roadmap." }],
    "skills": [{ "name": "plan-quarter", "description": "Plans the next quarter from the open tickets." }],
    "composerCards": [{ "kind": "milestone", "label": "Milestone", "icon": "flag", "route": "/cards/milestone" }]
  },
  "permissions": {
    "required": [{ "scope": "tickets:read", "reason": "To place the project's tickets on the timeline." },
      { "scope": "artifacts:change", "reason": "To save the roadmap as an artifact." }],
    "optional": [{ "scope": "code:read", "reason": "To show which tickets have code on a branch." }]
  },
  "network": { "connect": ["api.acme.dev"], "resources": ["cdn.acme.dev"] },
  "needs": ["tickets"],
  "shortcut": "mod+j",
  "description": "Plan the quarter beside the code: drag tickets onto a timeline...",
  "releaseNotes": "Tickets moved to another sprint move on the timeline too.",
  "author": { "name": "Acme Tools", "url": "https://acme.dev", "logo": "ui/media/acme.png" },
  "logo": "ui/media/logo.png",
  "screenshots": [{ "path": "ui/media/timeline.png", "caption": "The quarter as a timeline" }],
  "category": "Planning",
  "license": "MIT",
  "links": { "website": "https://acme.dev", "support": "https://acme.dev/help", "privacy": "https://acme.dev/privacy",
    "terms": "https://acme.dev/terms" }
}
```

- **Permissions (`permissions`):** each is a `scope`, an area and an access (`tickets`, `artifacts`, `code`,
  `environments`, `members`; `read`, or `change`, which includes read), or `email:send`, with a `reason` of at most
  200 characters.
  `required` ones are granted with the app; `optional` ones only when an admin turns them on. An app with no
  `permissions` reads and changes nothing.
- **Where it shows (`shows.in`):** a plain chat (`chat`), a code chat (`session`), a ticket's studio (`task`), or any of
  them. This is what `PAGES_BY_KIND` decides for built-ins today. `repeats` lets it open in several tabs at once, as
  Tickets and Artifacts do.
- **Which chat it can call (`calls`):** whether the app may send work to the agent in a plain chat, which reads and
  answers but changes no code, or in a code chat, which gets a sandbox and a branch and can change code. Calling a code
  chat is its own permission, reviewed more closely and approved by the workspace. A screen's message (`ui/message`)
  never sends itself: it is put in that chat's box, after what the person had written, and they read it and send it.
  Without `calls`, an app writes in no chat.
- **Composer cards (`adds.composerCards`):** at most 10, each a lowercase `kind`, a `label`, an `icon` and a `ui`, the
  screen under `ui/` where one is picked. Each is a line in a code chat's `+` menu (plain chats have no `+` menu yet);
  picking it opens that screen in a dialog, in the app's sandbox, and the screen hands back `studio/card` with a
  `title` for the chip and the `text` the agent reads. The text goes with the message, named by its app and kind.
- **Permissions:** one per data area (tickets, artifacts, code, environments, members), each `read` or `change`.
  `change` includes `read`. Email is the one area with another access: `email:send`, read to the admin as "Send email". *(Shopify: a write scope grants read.)* Permissions are `required` or `optional`; an admin
  may leave optional ones out, so an app reads its actual grant, never assumes its manifest's. *(Slack `is_optional`,
  Shopify optional scopes.)*
- **Network:** the outside addresses the app may reach, split by use (`connect`, `resources`, `frames`). Everything else
  is refused. Adding an address is a permission change. *(Forge `permissions.external`, Figma `allowedDomains`, MCP Apps
  `connectDomains`.)*
- **Needs:** the groups it depends on. Reviews needs Changes, Go live needs Infrastructures.
- **Shortcut:** a suggestion. The user owns their keys, so two apps never claim the same one.
- **Server:** the app's backend, run by Studio (see Hosting). An app with only screens leaves it out.
- **Tools and skills (`adds.tools`, `adds.skills`):** each a lowercase name and what it does. Tools are what the app's
  backend gives the agent, named as the agent calls them (`move_to_quarter`); skills are what it teaches the agent,
  named as they are asked for (`plan-quarter`). Its page lists both; at most 50 of each.
- **Its page (`description`, `releaseNotes`, `author`, `logo`, `screenshots`, `category`, `license`, `links`):** what
  the app's page in Apps shows, all optional. The first screenshot is the page's banner, cropped to 16:7 (1600 by 700
  fits it whole). Images are files of the bundle under `ui/`, served on the app's own
  origin; links are `https://` only. Studio adds what it knows itself: when each version was uploaded and by whom, who
  added the app here, its size, and whether it is reviewed.
- **Its icon (`logo`):** a square image, drawn wherever the app is: its tab, Studio's menu, the tabs kept while apps
  load, its loading screen, its page in Apps and its row among the apps being built, and in a chat its card, its row
  in the chat's Apps and Add menu, and the Code tab's codebase switcher; without one, the glyph `group.icon` names. While an app is built in a
  chat, its App details drawer (the gear on its floating bar) uploads one: a square PNG, JPEG or WebP, 64 pixels
  across at least and 256 KB at most, refused otherwise, saved as `ui/icon.png` (at most 512 pixels across) on the
  chat's machine with `logo` pointing at it, to go out with the app's next version.
  Each time an app's save is stored, Studio keeps the icon its `logo` names as a file of its own in Studio's storage
  (`App.logo_key`, named by its sha256), and a dev install's icon is served from there, at `/_icon/<name>` on its own
  origin, so it shows while no machine runs the app; its other files still come from the machine. A logo that does
  not load falls back to the glyph.
- **`studioApi`:** the dated API version the app is built for. Studio refuses an app whose version it no longer
  supports. *(VS Code `engines`, Shopify dated versions.)*

### Installing

- **Per workspace, by people with `CanManageApps`.** A new capability in `backend/utils/capabilities/org/`
  (`can_manage_apps`), allowed for owners and admins. It covers installing, updating, removing, suspending, approving
  permissions and choosing projects. *(GitHub: organisation owners install.)*
- **The installer:** "Add app" opens it in three steps. Choose: the .zip goes straight to the bucket. Review: Studio
  reads the bundle without adding anything, and shows what the app adds (its tab, tools and skills), each permission
  with its reason (required ones locked, optional ones as switches), the addresses it reaches, and its projects. An
  update shows the versions, the release notes, the permissions it newly asks for, and that the workspace keeps its
  current version until then; optional permissions already granted stay on. Add: only now is the app added, with what
  was approved. A refused bundle says what to fix.
- **Members request,** with the Marketplace (step 7), once there are apps to ask for. A member who wants an app sends a
  request; everyone with `CanManageApps` is told, and approves or declines. An admin can turn requests off. *(GitHub
  "Install and request", Slack "Allow members to request apps".)*
- **Projects are a stored choice: all or selected.** The installation keeps `project_selection: all | selected`, and a
  list for `selected`. `all` includes projects created later; a project not on a `selected` list never sees the app's
  tabs, tools or cards. The install screen says "includes projects created later". *(GitHub `repository_selection`.)*
- **Each person chooses what shows.** People pin or hide an app's tab in their own launcher. This is a view choice, not
  an install.
- **Built-ins are always on, for every project.** Every team workspace has an installation for each built-in, made with
  the workspace, so they are listed with other apps; it cannot be suspended, removed or limited to some projects. People
  still hide a built-in tab in their own launcher.

### Acting for people

- **Two tokens, both short-lived (one hour), both checked by Studio:**
  - A **user token** when a person is using the app: the installation's grant and that person's own rights together,
    so an app never does more than the person could. Agent tools a person's chat calls always use it.
  - An **app token** for work with no person present (events, scheduled jobs): the installation's grant only.
  - An app may ask for a narrower token (one project, read only), never a wider one.
  - Studio checks every call itself; apps do not check their own permissions. *(GitHub installation and user tokens,
    Shopify online and offline tokens, Forge `asUser` and `asApp`.)*
  - Tokens are signed, not stored, and every call checks again that the person can reach the project and the app is
    on for it, so suspending an app or a person losing access takes effect at once.
- **Studio's API for apps** is at `/api/apps/<date>/`, the date the manifest's `studioApi` names: tickets, sprints and
  artifacts first, to list, read, make and change, each checked against the grant (reading needs `read`, anything
  else `change`). Changes go through the same rules as people's, as that person.
- **Screens never hold a token.** A screen asks Studio over the bridge (`studio/request`, a method and a path under the
  API); Studio gets the person's token for that tab's project, makes the call, and answers with its status and body.
- **No session cookies reach an app.** Its screens run on their own origin and talk to Studio only through the bridge.

### Hosting

- **Studio hosts all of an outside app: its screens and its backend.** The developer uploads a bundle; nothing of the
  app runs on the developer's servers unless the app chooses to call them. *(Forge hosted runtime: Atlassian runs the
  UI and the functions, and stores the data.)*
- **Screens** are the bundle's `ui/` files, served as they were uploaded on the app's own origin (see Running apps).
- **The backend** is the bundle's `server/` code, run by the launcher as the `app-server` role: a slim Node 22 image
  whose starter fetches the version's bundle straight from the bucket by a signed link and runs `server.entry` on port
  8766. Each installation gets its own container, so one workspace's data never shares a process with another's. It
  runs while the app is installed and active, restarts on a crash, and is stopped when the app is suspended or removed;
  a reconciler every 5 minutes starts any that should run and does not. The runtime is declared (`server.runtime`);
  `node22` first. Its share is small (half a CPU, 512 MB, 128 processes) because it serves requests and builds nothing.
- **The backend's secret:** each start gives its container a new token (`AppBackend.new_token`), the backend's id and a
  secret whose hash alone is kept. It shows it as `Authorization: AppBackend <token>` to fetch its code
  (`/api/apps/backend/boot/`) and, from 4c-2, its storage; the app reads it as `STUDIO_APP_TOKEN`.
- **Storage:** the backend keeps its data in Studio, per installation: a key-value store (`AppStorage`) and files in the
  bucket, both counted against limits and removed with the installation on Removing's schedule. It has no database of
  its own. *(Forge storage API.)* Only the backend reaches them, with its container's token, under
  `/api/apps/backend/`:
  - **Keys:** `storage/` lists them (`?prefix=`); `storage/<key>` reads, sets (`PUT {"value": …}`) and deletes one. A
    key is printable text of up to 200 characters, a value any JSON of up to 256 KB, 50 MB in all.
  - **Files:** `POST files/` with the name, type and exact size grants a signed link to put it straight to the bucket;
    `files/<id>/confirm/` counts it once the bucket holds what was granted; `files/<id>/` gives a link to read it, or
    deletes it. 1 GB in all. Studio never carries the bytes; a file granted and never put is swept after a day.
  - The sizes are settings (`APP_STORAGE_BYTES`, `APP_FILE_BYTES`). A removed installation's keys and files are deleted
    30 days after its removal, by a daily task.
- **Who talks to whom:**
  - The app's screens reach their own backend through Studio, with the person's user token; never directly. A screen
    calls `server/<path>` under the dated API over the bridge (`/api/apps/<date>/server/<path>`); Studio passes it on
    with `X-Studio-Token` (the person's token, for the backend to call Studio's API as them), `X-Studio-Project` and
    `X-Studio-Person`. Answers past 5 MB or 30 seconds are refused.
  - The screens may also call the app's remote backend, at the addresses `network.connect` lists. The frame's CSP
    allows those and nothing else.
  - The backend calls Studio's API with its tokens, and outside addresses only through the egress proxy, limited to the
    manifest's `network.connect`.
  - Agent tools may be served by the hosted backend (`"tools": { "server": "hosted" }`) or by a remote MCP server at a
    listed address; both go through Studio's MCP gateway.
- **Events** (see Events to apps) are delivered to the hosted backend when it has one, otherwise to the screens.
- **Limits:** CPU, memory and processes per installation (half a CPU, 512 MB, 128 processes), each call from a screen
  cut off at 5 MB or 30 seconds, and storage within the workspace's limits; on top of the AI limits.

### Running apps

- **Built-in apps run in Studio** as React, as today.
- **Outside apps' screens run in a sandboxed frame, each app on its own origin:** `<app-hash>.<apps domain>`, on a
  registrable domain apart from Studio's, listed on the Public Suffix List. Studio serves the files with their CSP in
  the response headers, so no proxy frame sits between. One shared apps domain is not enough, because apps could read
  each other's storage. *(ChatGPT's per-app `web-sandbox.oaiusercontent.com`, Google's guidance on hosting user
  content, Figma's null-origin UI frame.)*
- **The frame's CSP comes from the manifest:** `connect-src 'none'` unless addresses are listed, no popups, no top
  navigation.
- **The backend's outside calls go through Studio's egress proxy**, which refuses hosts the manifest does not list, as
  the sandboxes' `egress` does today. *(Forge `fetch.backend`.)* It is a proxy of its own (`app-egress`, the egress
  image with `EGRESS_APPS`), so the sandboxes' list never applies to apps: the starter gives the app `HTTPS_PROXY`
  signed in with its backend's id and secret, squid asks Studio (`POST /api/apps/egress/check/`, with the key both
  share, `APP_EGRESS_KEY`) whether that backend is a running, active app's and whether its version lists the host in
  `network.connect`, matched whole, and keeps each answer a minute. HTTPS to port 443 only, never a private address.
  With no apps' proxy set up, an app's backend reaches nothing outside.
- **The bridge is MCP Apps,** JSON-RPC over `postMessage`, so apps already built for MCP hosts work with little change:
  - `ui/initialize`, tool input and results, `ui/message`, `ui/update-model-context`.
  - Messages are accepted only from the app's own frame window (or its `MessageChannel` port), never by origin alone,
    since a sandboxed frame's origin reads `null`.
  - Nothing the frame sends is trusted for permissions; Studio decides from the token.
  - *(MCP Apps spec 2026-01-26; postMessage guidance on MDN.)*
- **Context and theme:** on start the bridge gives the app where it is open (workspace, project, chat, branch, the
  person) and Studio's theme as CSS variables (colours, fonts, light or dark), and sends a change whenever the theme
  changes. The UI kit is published as a package, but the variables are the contract. *(MCP Apps `hostContext` and
  `host-context-changed`, VS Code `--vscode-*` variables, Forge `view.theme.enable()`.)*
- **An app's overlays dim the whole window.** A frame cannot draw outside itself, so while a screen has a drawer or
  dialog open the SDK tells Studio (`studio/notifications/overlay`, with the overlay's colour and backdrop filter), and
  Studio lays the same shade over its own page around the frame, and lifts the frame over the bars it draws on it, so
  those dim under the app's own shade. A click on that shade, or Escape anywhere in Studio,
  sends `studio/notifications/overlay-dismiss`, and the SDK presses Escape on the screen's top dialog. The kit's
  drawers and dialogs need nothing; an app's own overlay is marked with `data-studio-overlay`. Studio offers it as
  `studio.overlay` in `ui/initialize`, and draws only a colour and a filter of blurs and tones, never a URL.
- **A tab keeps its place.** An app's frame, once its tab is shown in a chat, stays loaded while the tab is open, hidden
  behind whichever tab is shown, so going to another tab and back finds it as it was. For when it does load again (the
  chat reopened, the page reloaded), a screen saves its view with `studio/state/set` (`{"state": …}`, JSON of up to
  16 KB: where it was, not its data), kept per chat beside the built-in tabs' views, and gets it back on start as
  `studio.state` in `ui/initialize`'s result. *(ChatGPT Apps SDK `setWidgetState` and `widgetState`.)*

### Artifact types

- **Studio owns the content.** It stores it, keeps versions, comments, sharing, search and undo, and resolves conflicts.
  The editor frame is given the content and sends edits back; it never saves on its own. *(VS Code custom text editors:
  the host's document, the webview posts edits.)*
- **Each type versions its content schema** (`schema` in the manifest) and ships a migration for each step.
- **Readable without the app.** A type's viewer can be drawn read-only by Studio from the stored content, so artifacts
  stay readable when the app is removed, suspended or not on for the project.

### Agent tools

- **Through an MCP server**, reached only through Studio's MCP gateway, as connectors are today: tokens never enter the
  sandbox, every call is logged, and connector rules (on, ask, off; results are untrusted content) apply.
- **Studio is the MCP server the agent sees** for each app on for the project, in plain chats and code chats alike.
  It lists the tools the app's backend gives (`tools/list` to its `studio/mcp`, plain JSON-RPC over POST, no session),
  keeps only those the manifest declares, with the manifest's description, and passes each call on with the person's
  token, as a screen's calls are. A tool's input schema is the backend's; whether it only reads is its `readOnlyHint`.
- **Skills are files of the bundle** (`adds.skills[].file`, Markdown under `skills/`, at most 32 KB), kept with the
  version. Studio adds a `read_skill` tool to the app's server, which answers with one; an app with skills and no
  backend has only that tool.
- **Who may call a tool** is declared per tool (`callers`): the agent, the app's own screen, or both; the agent when
  left out. A screen calls one with the bridge's `tools/call`, which Studio makes for it
  (`POST /api/apps/<date>/tools/call/`, with the person's token), and refuses a tool not marked for screens.
  *(MCP Apps `_meta.ui.visibility`.)*

### AI and limits

- **Every AI call goes through Studio's AI gateway.** Apps never hold model keys. An app calls
  `POST /api/apps/<date>/ai/messages/` with a person's token: an optional `system`, the `messages` so far (taking
  turns, starting and ending with the person, at most 50) and `max_tokens` (at most 4096, 1024 when left out). Studio's
  chat model answers, the one chats use; apps neither choose nor see it. The workspace pays in credits, as for a chat
  turn, and an out-of-credits workspace gets the same 402. The answer is the text, why the model stopped, and the
  tokens it used.
- **Every AI call names the app it came from,** where one did: the app, its version, its group and the installation,
  with the person and the chat when there are any. This covers a call from an app's screen, a chat an app called, and
  an app's agent tool used in a chat. Built-ins are apps, so their calls carry it too (Security's triage, Artifacts'
  writing); a call no app made, such as the chat itself, carries none. The usage record, the limits and the audit all
  read it, so spending and behaviour can be seen per app. The usage record (`LLMUsage`) holds the app, its version and
  the installation, with the kind `app_call`; the gateway's calls fill them in.
- **Limits, later:** not built yet, and a feature of its own: a credit cap per action (in the manifest), a credit limit per app per workspace (set by the admin), and a
  rate limit per installation that grows with the workspace. Studio answers with rate-limit headers and a wait hint.
  *(GitHub per-install rate limits, Forge per-minute LLM limits.)*

### Updates and versions

- **Same permissions, automatic.** A version that keeps the same permissions, network and `calls` reaches every
  installation by itself.
- **New permissions wait for the workspace.** A version that adds a permission, an address or `calls: session` is
  reviewed again, and each workspace keeps running its current version until an admin approves. Removing permissions
  needs no approval. *(Forge major and minor versions, GitHub keeps current permissions until approved.)*
- **Each installation is pinned to a version and its code's SHA-256 checksums.** Studio serves exactly what it
  reviewed. *(Grafana signed manifests.)*
- **The Studio API is dated** (`2027-01`), each version supported at least 12 months, with 6 months' notice before one
  is removed. Model changes behind the AI gateway may come with shorter notice, and the terms say so. *(Shopify API
  versions, Forge deprecation policy.)*

### Review and the Marketplace

- **Studio hosts every outside app's code.** Developers upload a bundle; what was reviewed is what runs. *(Forge hosted
  runtime.)*
- **Every version is scanned automatically** (malware, known-vulnerable libraries, obfuscated code, which is refused).
  New apps and versions that add permissions are also reviewed by a person. Apps asking to change code, change
  environments or call a code chat get a deeper review. *(VS Code malware scanning on every version, Chrome and Slack
  scaling review to permissions, Atlassian's automated and manual stages.)*
- **Each permission needs a reason** the reviewer can test. *(Slack.)*
- **Later: a verified publisher badge**, from domain proof and six months in good standing. *(VS Code.)*

### Removing, suspending and stopping

- **An admin can suspend** an installation (undoable) **or remove** it.
- **Removing** takes the app's tabs, tools and cards away at once. Its stored data is kept for 30 days: reinstalling
  within that time brings it back, and after it the data is deleted. Artifacts of its types stay, drawn read-only. The
  app is sent a removal event and, at 30 days, a deletion event, and the terms require it to delete what it copied
  outside Studio within 30 days of that. *(Forge keeps data 28 days; Shopify `shop/redact`.)*
- **Studio's own enforcement** goes in steps: a warning with time to fix, hidden from the Marketplace, paused, then
  stopped. For an app attacking people, Studio stops it everywhere at once, and workspace admins cannot turn it back on.
  Admins are told why. *(Atlassian enforcement policy, Chrome's ladder and malware disable, VS Code's block list.)*
- **Publishers** must report a security incident to Studio within 24 hours, and fix critical issues within 10 days.
  *(Atlassian.)*

### Events to apps

Installed, removed, suspended, resumed, permissions approved, projects added or removed (with the selection), and the
data areas the app subscribed to (a ticket moved, a pull request opened), within its permissions. No polling. *(GitHub
`installation` and `installation_repositories` events.)*

- **What is sent:** every app with a backend is sent what happens to it (`app.installed`, `app.suspended`,
  `app.resumed`, `app.removed`, `app.permissions_approved`, `app.projects_changed`). The manifest's `events` lists the
  data areas it is also sent changes of, for the projects it is on for: today `tickets` and `artifacts`
  (`ticket.created`, `ticket.updated`, `ticket.deleted`, and the same for artifacts). Each area listed needs a
  permission to read it, and is sent only while that is granted. A suspended or removed app is sent none.
- **How:** Studio posts each event as JSON to the backend's `/studio/events`, with `X-Studio-Event` (its type) and
  `X-Studio-Delivery` (its id): `id`, `type`, `occurred_at`, `installation_id`, `workspace_id`, `project_id`, and
  `data`, the ticket or artifact as Studio's API gives it, or only its `id` once deleted. Oldest first, at least once;
  a 2xx answer takes it. Studio keeps the event in the same save as the change, tries it for a day, then gives up.
  A backend about to stop is sent what is waiting first, so it hears of its removal.
- **Read-only for now:** an event carries no token. A backend acts on Studio's data only through a person's screen,
  until the app token (step 5) lets it act as the app.

### Email

- **An app emails any address with Studio's mail,** given `email:send`. Its screen's backend calls
  `POST /api/apps/<date>/email/send/` with the person's token (`request.studio.email.send(…)` in the SDK); its backend,
  for mail no request started such as a reminder on a timer, calls `POST /api/apps/backend/email/send/` with its own
  (`backend.email.send(…)`). The send is `to` (1 to 10 addresses), a one-line `subject` (at most 150 characters), its
  `text` (at most 10,000) and at most one `action` button (a label and a web address). Each address gets its own
  email; the answer is each one's id and state.
- **Studio's template, not the app's HTML.** The app writes text; Studio lays it out as its other emails, escaped,
  with the app's name over the headline and as the signature, the workspace under it. It comes from Studio's address
  under the app's name ("Agreement Desk via Blacksmith Studio"). An app cannot send HTML, pick a sender, or leave out
  the way to stop it, so it cannot make a Studio email look like someone else's.
- **Unsubscribing.** Every email ends with an Unsubscribe link and carries `List-Unsubscribe` with one-click
  (RFC 8058), so a mail app's own button works. The link is signed, never expires, and stops every app in that
  workspace emailing the address (`AppEmailSuppression`). Sent to again, the address is kept but not sent to: its state
  is `suppressed`.
- **Caps.** An installation sends at most 200 emails a day, and 10 a day to one address; past either the whole send is
  refused with 429 and `Retry-After`. A send may carry a `key`: sent again with it, an address already sent it gets
  nothing more, so a retry never emails anyone twice.
- **What is kept.** Each email (`AppEmail`): the address, the subject and text, who it was sent as (none for the
  backend), and whether it was sent, failed after four tries, or not sent because the address unsubscribed. The audit
  keeps how many addresses a send went to, never which.

### Audit

Every call an app makes is recorded with the app, its version, the installation, the person if any, what it changed, and
how it went. Reads are summarised per call, not stored. Installs, permission approvals and suspensions are recorded too.
Kept 180 days, shown to admins, exportable. *(GitHub audit log keeps 180 days; Slack tags app actions with the app.)*

- **What is kept.** Each call to Studio's API with an app's token, allowed or not, as its method and path; a read keeps
  how many rows it was given, a change the names of the fields it sent, a model call its tokens, never the data. Each
  tool call, from the agent or a screen, with the arguments' names. Installs, updates, permission and project changes,
  suspending, resuming and removing, with the admin who did it. Outcomes are done, refused (not allowed, or asked
  wrongly) or failed.
- **Where.** The app's page has an Activity section, newest first and loaded as the admin scrolls, with Export CSV for
  the whole 180 days. `GET /api/organizations/<org_id>/apps/<installation_id>/audit/` (filter by `action` or
  `outcome`) and `.../audit/export/`. The nightly purge deletes older entries.

### Developers and self-hosting

- **Dev installs:** `blacksmith-apps dev` runs an app from the developer's machine inside their workspace, without
  uploading or review. It shows to everyone in the workspace, marked "In development", next to any uploaded version of
  the same app, which stays as it was. The CLI opens a websocket out to Studio (`/ws/apps/dev/`, signed in with its
  key) and sends the manifest and skills; Studio keeps it as its own app, one per developer, workspace and app id,
  granted everything it asks for. Everything Studio sends a hosted backend goes down the websocket instead: screen
  files, which the CLI serves from `ui/`, and the backend's requests, tool calls and events, which it passes to the
  backend running locally. When `dev` stops the install stays: its tab says to run `dev` again and its tools say it is
  not running. `dev --remove` removes it, and Studio does after 14 days unused. *(Forge tunnel, `shopify app dev`.)*
- **SDK and CLI:** the SDK (`packages/apps-sdk`): `/screen` speaks the bridge from a tab or picker, `/server` answers
  Studio's tool calls and events and gives the backend its storage, files, email, AI and Studio's API as the person, and
  `/protocol` holds the bridge's names, which Studio's own host code imports too. A CLI creates, checks, bundles and
  uploads an app; it signs in by browser approval (a short code, approved in Studio) and gets a key that only manages
  apps. Both are built in the repo and published to npm by hand, under a name chosen then. The UI kit as a package
  comes later.
- **The CLI (`packages/apps-cli`, `blacksmith-apps`):** `login`, `logout`, `whoami`, `init`, `bundle`, `check`,
  `upload`. `login` begins a sign-in, prints the code and opens `/developer/sign-in?code=` in Studio; the person picks a
  team workspace they manage apps in and approves, and the CLI, polling, takes its key once. The key
  (`DeveloperKey bsk_…`) acts as its person, only on that workspace's bundle endpoints (upload grant, review, add) and
  `/api/apps/developer/me/`; managing apps is still checked on every call. Keys are listed and revoked in Settings →
  Security; `logout` deletes its own. `bundle` bundles each page's scripts and the backend's entry with esbuild, so the
  SDK travels inside them, and leaves out the developer's files (`node_modules`, `dist`, dotfiles, lockfiles).
  `upload` grants optional permissions only when named (`--grant`, `--grant-optional`). The publish workflow runs by
  hand and refuses a package still marked private.
- **The bucket:** a backend always reaches Studio's own bucket through the egress proxy, where its signed file links
  point, besides the hosts its manifest lists.
- **The apps domain.** Outside apps run only where an apps domain is set: a second registrable domain for their
  origins. A server with one domain runs built-ins only, and the Apps page says why. Local development uses
  `*.localhost`, which browsers treat as separate sites.
- **Self-hosted Studio** installs an app from a signed file or a URL, by admins only, labelled "Not reviewed" unless it
  came from the Marketplace. It can pull Studio's signed block list, so a stopped app stops there too. It uses its own
  AI keys. *(VS Code `.vsix` installs, Shopify custom apps.)*

## The first apps

Every tab Studio has today, as app groups:

| App group | Section | Shows in | Agent tools | Composer | Also |
|---|---|---|---|---|---|
| Tickets | Work | plain chat, code chat | Planning | ticket card, "Add a ticket" | opens in several tabs |
| Artifacts | Work | plain chat, code chat | Writing | artifact card, "Add an artifact" | 8 apps, one per artifact type; several tabs |
| Code | Work | all | Code, GitHub | code card, the `\` picker | read-only in a plain chat |
| Changes | Work | code chat, ticket | | | badge: files changed |
| Test cases | Check | code chat, ticket | | | badge: failing or unchecked cases |
| Reviews | Check | code chat, ticket | | review note cards | the hidden Code review tab |
| Security | Check | plain chat, code chat | Security | threat card | |
| Previews | Check | code chat, ticket | | design note cards | |
| Infrastructures | Ship | plain chat, code chat | Infrastructure | log line card | |
| Go live | Ship | code chat, ticket | | | its own button in the bar |

"Your chat" (the chat a session started from) stays core.

## Data model

A new Django app, `apps.studio_apps`:

- `App`: id (`acme.roadmap`), publisher, `built_in`.
- `AppVersion`: the app, version, manifest, `studio_api`, the bundle in the bucket and its checksums, review status.
- `AppInstallation`: workspace, pinned version, granted permissions, `project_selection`, status (active, suspended,
  removed), removed at.
- `AppInstallationProject`: the projects of a `selected` installation.
- `AppRequest`: who asked, for which app, the answer.
- `AppAuditEntry`: as in Audit.
- `AppStorageEntry`: one key an app's backend keeps, per installation, with its JSON value and size.
- `AppFile`: one file an app's backend keeps in the bucket, per installation: name, type, size, key, granted or stored.
- `AppBackend`: an installation's hosted backend: its version, state (starting, running, failed, stopped), container,
  endpoint and the hash of its container's secret.
- Studio's existing AI usage record gains the app, version and installation, empty for a call no app made.

On the frontend, `STUDIO_PAGES`, `PAGES_BY_KIND`, `StudioMain`'s chain of tabs, `tabBadges` and `artifact-mark.ts`'s
`MARKS` become reads of one registry, filled from the built-ins' manifests and the workspace's installations.

## Steps

1. **The registry, built-ins only.** The manifest format and the registry. All ten tabs move onto it together; the
   hard-coded lists go. Nothing changes for people.
2. **Artifact types as apps** in the Artifacts group, on the frontend and the backend (`DocumentFormat` becomes the
   registry's types).
3. **Installing.** The models, `CanManageApps`, built-ins installed in every team workspace, project choice, suspend and
   remove, and the Apps page in the workspace's settings. The controls for outside apps show with step 4.
4. **Running outside apps,** in four parts. Outside apps need an apps domain (`APPS_DOMAIN`); until step 7, an admin
   uploads a bundle into their own workspace, labelled "Not reviewed".
   - **4a. Screens:** uploading a bundle, serving its `ui/` on the apps domain with the CSP from the manifest, the tab
     frame, the MCP Apps bridge with context and theme.
   - **4b. Tokens and the Studio API:** permissions in the manifest, the installer, user tokens, the API for tickets
     and artifacts checked against the grant, screens calling it over the bridge.
   - **4c. The hosted backend,** in three parts. **4c-1:** running `server/` in a container per installation, kept
     running, and screens reaching it through Studio with the person's token. **4c-2:** `AppStorage` and files.
     **4c-3:** events delivered to the backend.
   - **4d. Network:** the egress proxy for the backend, limits.
5. **The agent and apps,** in three parts.
   - **5a. Agent tools and skills,** in plain chats and code chats, through Studio's MCP gateway.
   - **5b. Calling chats and composer cards:** a screen sends work to a plain chat or a code chat; a card is picked on
     the app's screen, which gives a title and the text the agent reads, carried in the message as other chips are.
   - **5c. The AI gateway for apps,** with every call it makes named in the usage record by its app, version and
     installation (5c-1), and then the audit of every call an app makes (5c-2). Limits come later, as a feature of
     their own.
6. **Developer tools,** in three parts. **6a:** the SDK. **6b:** the CLI and its sign-in, and a release workflow run
   by hand. **6c:** dev installs and the tunnel.
7. **The Marketplace.** Upload, scanning, review, listing, updates, enforcement.
8. **Self-hosted installs** from a file or URL, and the block list.

## Open questions

- **Groups taking outside apps:** which built-in groups besides Artifacts take apps (a check in Security, a deploy target
  in Infrastructures).

## Sources

Installing and permissions:
- GitHub Apps: [installing](https://docs.github.com/en/apps/using-github-apps/installing-a-github-app-from-a-third-party),
  [repository selection](https://docs.github.com/en/apps/using-github-apps/reviewing-and-modifying-installed-github-apps),
  [access requests](https://docs.github.com/en/organizations/managing-programmatic-access-to-your-organization/limiting-oauth-app-and-github-app-access-requests),
  [updated permissions](https://docs.github.com/en/apps/using-github-apps/approving-updated-permissions-for-a-github-app),
  [installation tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app),
  [acting for a user](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-with-a-github-app-on-behalf-of-a-user),
  [events](https://docs.github.com/en/webhooks/webhook-events-and-payloads),
  [rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)
- Slack: [app approval](https://slack.com/help/articles/222386767-Manage-app-approval-for-your-workspace),
  [approval API](https://docs.slack.dev/admins/managing-app-approvals/),
  [manifest](https://docs.slack.dev/reference/app-manifest),
  [Marketplace guidelines](https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements),
  [audit logs](https://docs.slack.dev/admins/audit-logs-api)
- Shopify: [access scopes](https://shopify.dev/docs/api/usage/access-scopes),
  [tokens](https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens/online-access-tokens),
  [privacy webhooks](https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance),
  [API versions](https://shopify.dev/docs/api/usage/versioning)
- Microsoft Teams: [managing apps](https://learn.microsoft.com/en-us/microsoftteams/manage-apps),
  [permissions and consent](https://learn.microsoft.com/en-us/microsoftteams/app-permissions-admin-center)

Atlassian Forge:
[permissions](https://developer.atlassian.com/platform/forge/manifest-reference/permissions/),
[versions](https://developer.atlassian.com/platform/forge/versions/),
[storage after uninstall](https://developer.atlassian.com/platform/forge/runtime-reference/storage-api/),
[shared responsibility](https://developer.atlassian.com/platform/forge/shared-responsibility-model/),
[Custom UI frames](https://developer.atlassian.com/platform/forge/custom-ui/iframe/),
[bridge](https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/view/),
[tunnel](https://developer.atlassian.com/platform/forge/tunneling/),
[deprecation policy](https://developer.atlassian.com/platform/forge/deprecation-policy/),
[limits](https://developer.atlassian.com/platform/forge/platform-quotas-and-limits/),
[Marketplace security review](https://developer.atlassian.com/platform/marketplace/app-approval-security-workflow/),
[enforcement](https://developer.atlassian.com/platform/marketplace/marketplace-security-enforcement-policy/),
[incidents](https://developer.atlassian.com/platform/marketplace/app-security-incident-management-guidelines/)

Extensions and isolation:
- VS Code: [activation events](https://code.visualstudio.com/api/references/activation-events),
  [custom editors](https://code.visualstudio.com/api/extension-guides/custom-editors),
  [webviews](https://code.visualstudio.com/api/extension-guides/webview),
  [built-in extensions](https://github.com/microsoft/vscode/tree/main/extensions),
  [runtime security](https://code.visualstudio.com/docs/configure/extensions/extension-runtime-security)
- Grafana: [plugin.json](https://grafana.com/developers/plugin-tools/reference/plugin-json),
  [signing](https://grafana.com/developers/plugin-tools/publish-a-plugin/sign-a-plugin)
- Backstage: [extensions](https://backstage.io/docs/frontend-system/architecture/extensions)
- Figma: [how plugins run](https://developers.figma.com/docs/plugins/how-plugins-run/),
  [manifest](https://developers.figma.com/docs/plugins/manifest/),
  [plugin security](https://www.figma.com/blog/an-update-on-plugin-security/)
- MCP Apps: [specification](https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx);
  ChatGPT apps: [UI](https://developers.openai.com/apps-sdk/build/chatgpt-ui)
- Browsers: [iframe sandbox](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe),
  [postMessage](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage),
  [hosting user content](https://web.dev/articles/securely-hosting-user-data)
- Chrome Web Store: [review and enforcement](https://developer.chrome.com/docs/webstore/review-process),
  [permission warnings](https://developer.chrome.com/docs/extensions/develop/concepts/permission-warnings)
