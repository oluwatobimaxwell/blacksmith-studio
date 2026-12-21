# App builder

**Status:** steps 1–6 built; 7 and 8 planned · **Builds on:** [the apps framework](apps-framework.md)
(dev installs, the tunnel, `blacksmith-apps`), chat sandboxes (`backend/apps/sandboxes`), the code chat's file editor
(`features/studio/code`), the agent's skills (`backend/services/claude_code/plugin/skills`) and Studio's files in the
bucket

People build a Studio app inside Studio, with the agent and by hand, and watch it work in its tab as they go. Nothing is
uploaded by hand, nothing is installed on their computer, and no repository is needed.

## Approach

An app stays real code that an agent writes. Studio keeps that code itself, in the bucket, and works on it in a chat's
sandbox, which plays the developer's computer: Studio runs `blacksmith-apps dev` there, so the app shows in its tab as a
dev install does. A repository is optional, connected when someone wants one.

## Decisions

- **The code is kept in the bucket.** Each app's source is one compressed archive in the bucket, owned by the
  workspace. Studio grants the reads and writes and records each archive; the files go straight between the sandbox and
  the bucket, never through Studio's server.
- **History:** the last 20 saved archives, and the source of every published version, kept for good. Any saved archive
  can be restored as the latest.
- **An app is built in a code chat.** Any code chat can be set to work on any of the workspace's apps, as it is handed
  a ticket; it keeps its tabs, branch and pull request for the project's code. Each app's folder sits in the chat's
  sandbox beside the project's repository, never inside it, with a git history of its own, so the project's code and an
  app's never mix: Changes, the branch and the pull request are the repository's alone. Nothing is locked: a chat works
  on any number of apps, and any number of chats on one app. A save newer than a chat's folder, from another chat or a
  restore, is merged into what the chat changed as its next turn starts or as it saves, never written over; clashes
  are left in the files for the agent to settle, and the folder is not saved until they are. A folder the chat did not
  change is never saved. Each turn checks again that the chat's owner may still change the app. Chats stay their
  owner's.
- **The sandbox has the source while it works.** As each turn of a chat on an app starts, the app's latest archive is
  unpacked into its folder, unless the folder already is that save. It packs the folder back into a new archive after each
  agent turn, after each hand save, and before it sleeps, so a lost sandbox loses at most the last few seconds.
- **The sandbox is the CLI's computer.** Its image carries `blacksmith-apps` and the apps packages (SDK, React, UI kit
  for apps), installed from the frontend's lockfile at `/opt/blacksmith-apps`. The app's folder links the kit's
  `node_modules`, so its packages resolve from there and nothing comes from npm. It reaches Studio on the sandbox network
  (`ws://backend:8000`).
- **Studio signs the CLI in and keeps `dev` running.** Studio issues one developer key per chat, the chat owner's, kept
  in the sandbox and passed to the CLI in its environment. The key opens a dev connection for the chat's own apps only,
  works nowhere else, stays out of the person's key list, and is revoked when the chat is deleted. Studio starts `dev`
  for each app folder once a turn has brought the folders in. `dev` stops when the sandbox sleeps, and when the chat no
  longer works on the app. The agent never starts it. Studio also closes the chat's connection itself when the app is
  taken off or the chat is deleted, rechecks on every renewal, and leaves alone a connection that took over since.
- **One dev install per person per app.** A chat's `dev` and the person's own computer share it, and the last one to
  connect wins. The dev install records which chat ran it last, if any. When that chat stops running it, or is deleted,
  the dev install stays and says it isn't running; it goes after 14 days unused, or when removed by hand.
- **The not-running tab:** for a chat's dev install, it says the chat's machine is asleep and will start again when the
  chat next works. The chat's owner gets an "Open the chat" link; teammates are told only that it ran in a chat.
- **Who sees it:** everyone in the workspace, marked "In development", as dev installs are now.
- **Updates on save:** the app's tab reloads its screen on every save. Swapping changed React components in place,
  keeping what is on screen, comes later (step 8).
- **Publish:** an admin presses Publish on the app's page, on its "Being built" row, or on a card the agent offers in a
  chat on the app (the agent never publishes by itself). Studio installs it through the same checks as an upload, as
  that admin, and keeps the archive as the version's source.
- **A build box builds it.** A short-lived container from the sandbox image, with no repository and no agent: it
  unpacks the latest save, writes the version into its manifest, saves that as a new save, builds the bundle, puts both
  straight into the bucket, and is removed. One build per app at a time. The admin sees it working, then the new
  version or why it was refused, pushed as it happens.
- **The version:** the dialog suggests the next patch after the newest published version (0.1.0 → 0.1.1), or the
  saved one when that is already new; editable, and refused if not newer than the published one.
- **Download:** the app's page gives a signed link to the latest archive, as a zip.
- **Connect a repository:** Studio pushes the source to a new or chosen repository, and from then on the repository is
  the app's home: it is built in a code chat on a project for that repository, with branches and PRs, and the bucket
  copy stops being updated. Disconnecting copies the repository's default branch back into the bucket.
- **The agent knows how.** A `build-app` skill points the agent at the app's `AGENTS.md`, which `blacksmith-apps init`
  writes into every new app: how a Studio app is laid out, the typed `studio.use…` hooks, the UI kit and the commands.

## Starting one

- **From the Apps page:** "Build an app" asks for a name, its id (suggested from the workspace and the name, fixed once
  made), the project to build it in and what it should do. Studio makes the app, recorded as made in that project, and
  opens a new code chat there on it, with what it should do as the first message. The agent makes the app with `init`
  under that id.
- **From a chat:** asked for a new app, the agent first has the developer pick its name, id and what it does from its
  own suggestions, then makes it with the `start_app` tool, which adds it to the chat; its folder
  comes in as the next reply starts. It never builds one in another app's folder.
- **Until it is published:** it is listed under "Being built" on the Apps page, with "Open in builder" (a new code chat
  in its project), and in the Code tab of that project's chats.
- **Guard:** a folder is not saved while its manifest gives an id other than its app's. `blacksmith-apps upload` also
  says no in a chat's sandbox, as a courtesy: the sandbox holds no sign-in to upload with.
- **From an app's page:** "Open in builder", for an app made in the builder. An app uploaded as a bundle has no source
  in Studio, so it can't be opened.

## Steps

1. **The sandbox can build apps.** The image carries the CLI and the apps packages, with the app's folder inside them;
   the CLI takes its sign-in from the environment; `init` writes `AGENTS.md`; the `build-app` skill.
2. **App source in the bucket.** The archive and its history, signed reads and writes, kept versions, restore and
   download.
3. **A code chat on apps.** (a) Setting the apps a chat works on; each app's folder beside the repository, from its
   latest save, saved back after each turn and before the sandbox sleeps. (b) Each app under the repository in the Code tab,
   read from its latest save, which every turn and hand save makes, so it reads the same with the sandbox up or
   asleep. Edited by hand while the machine runs: written into the folder, then saved. The code search covers the
   repository only. Owners and admins add and remove the chat's apps in its details.
4. **Studio runs `dev` in the sandbox of a chat on an app.** The chat's key; `dev` started at each turn and stopped with
   the sandbox or the app's removal; the sleeping notice linking the owner to the chat.
5. **"Build an app"** on the Apps page, and "Open in builder".
6. **Publish from Studio.** (a) The build box and the publish call, with its pushed progress; (b) Publish on the
   app's page and its "Being built" row; (c) the agent's publish card in a chat on the app.
7. **Connect and disconnect a repository.**
8. **In-place updates:** changed React components swap in without a reload.

## Not in scope

- Building an app uploaded only as a bundle.
- The Marketplace (deferred).
