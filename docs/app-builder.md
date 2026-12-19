# App builder

**Status:** planned, not built · **Builds on:** [the apps framework](apps-framework.md) (dev installs, the tunnel,
`blacksmith-apps`), chat sandboxes (`backend/apps/sandboxes`), the code chat's file editor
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
- **An app is built in a build chat, which belongs to the app,** opened from the Apps page, not from a project. It is a
  kind of chat of its own: the same agent, sandbox and file editor as a code chat, working in the app's folder instead
  of a branch. One build chat works on an app at a time; opening another while it works says who is building it.
- **The sandbox has the source while it works.** When a build chat's sandbox starts or wakes, it unpacks the latest
  archive into the app's folder. It packs the folder back into a new archive after each agent turn, after each hand
  save, and before it sleeps, so a lost sandbox loses at most the last few seconds.
- **The sandbox is the CLI's computer.** Its image carries `blacksmith-apps` and the apps packages (SDK, React, UI kit
  for apps), installed from the frontend's lockfile at `/opt/blacksmith-apps`. The app's folder is `app/` inside it,
  so its packages resolve from there and nothing comes from npm. It reaches Studio on the sandbox network
  (`ws://backend:8000`).
- **Studio signs the CLI in and keeps `dev` running.** Studio issues a developer key for the build chat, held by the
  person who started it, passes it to the CLI in its environment, and revokes it when the chat ends. It starts `dev`
  with the sandbox and stops it with it; the agent never starts it. When the sandbox sleeps the app's tab says so and
  links to the build chat, whose opening wakes it.
- **Who sees it:** everyone in the workspace, marked "In development", as dev installs are now.
- **Updates on save:** the app's tab reloads its screen on every save. Swapping changed React components in place,
  keeping what is on screen, comes later (step 8).
- **Publish:** an admin presses Publish. Studio bundles the latest archive in the sandbox, installs it through the same
  checks as an upload, as that admin, and keeps that archive as the version's source. The manifest's version must be
  new, as for any upload.
- **Download:** the app's page gives a signed link to the latest archive, as a zip.
- **Connect a repository:** Studio pushes the source to a new or chosen repository, and from then on the repository is
  the app's home: it is built in a code chat on a project for that repository, with branches and PRs, and the bucket
  copy stops being updated. Disconnecting copies the repository's default branch back into the bucket.
- **The agent knows how.** A `build-app` skill points the agent at the app's `AGENTS.md`, which `blacksmith-apps init`
  writes into every new app: how a Studio app is laid out, the typed `studio.use…` hooks, the UI kit and the commands.

## Starting one

- **From the Apps page:** "Build an app" asks for a name and what it should do, makes the app with `init` in a new build
  chat's sandbox, and the agent builds from there.
- **From an app's page:** "Open in builder", for an app made in the builder. An app uploaded as a bundle has no source
  in Studio, so it can't be opened.

## Steps

1. **The sandbox can build apps.** The image carries the CLI and the apps packages, with the app's folder inside them;
   the CLI takes its sign-in from the environment; `init` writes `AGENTS.md`; the `build-app` skill.
2. **App source in the bucket.** The archive and its history, signed reads and writes, kept versions, restore and
   download.
3. **Build chats.** The chat kind on an app; the sandbox unpacks the source and packs it back; the file editor on the
   app's folder; one build at a time.
4. **Studio runs `dev` in a build chat's sandbox.** The chat's key; `dev` started and stopped with the sandbox; the
   sleeping notice linking to the chat.
5. **"Build an app"** on the Apps page, and "Open in builder".
6. **Publish from Studio.**
7. **Connect and disconnect a repository.**
8. **In-place updates:** changed React components swap in without a reload.

## Not in scope

- Building an app uploaded only as a bundle.
- Two build chats working on one app at the same time.
- The Marketplace (deferred).
