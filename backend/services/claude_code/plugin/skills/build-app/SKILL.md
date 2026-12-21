---
name: build-app
description: Make a new Blacksmith Studio app, or build one this chat works on, from what the developer asks.
---

A Studio app adds tabs, tools and cards to Studio. Each app this chat works on has its own folder, beside the
repository.

1. For a new app, make it with the `start_app` tool, never in another app's folder, and never by changing an app's
   manifest id: Studio refuses to save a folder whose id isn't its app's. Before making it, ask with `AskUserQuestion`,
   in one go, and suggest an answer to each from what the developer said, the first marked "(Recommended)":
   - **Name:** two or three names that fit what it does.
   - **Id:** the ids `suggest_app_id` gives for those names that are not taken, the recommended name's first, said to
     be fixed once made. Never make one up: only that tool knows the workspace's handle.
   - **What it does:** what you understood it should do, in a sentence, and a fuller or narrower take on it, when the
     developer's ask leaves room.
   Make it with what they answer. Its folder comes in as the next reply starts: there, make the app with the
   `blacksmith-apps init` command Studio gives, keeping the id.
2. Read the app's `AGENTS.md` before changing anything, and follow it: it says how an app is put together, how screens
   call Studio and which components to use.
3. Build what was asked, in the layout `AGENTS.md` gives, and keep to it as the app grows:
   - One of each per file: one component, hook, route, tool, event handler or class, its file named after it.
   - Screens compose, components render, hooks think; on the server, routes and tools answer and services hold the
     rules and the storage. `ui/main.tsx` and `server/index.ts` only wire.
   - A new page goes in with `blacksmith-apps add page <name>` (`--path /notes/:id` for one with parameters), and is
     linked to by its `Path`, with `buildPath` for its parameters.
   - A shape both sides use lives once, in `shared/`. Split a file past about 300 lines.
4. Don't run `blacksmith-apps dev`, `bundle` or `upload`: Studio runs the app from this chat and shows it in its tab,
   updated on every save, keeps its code, and an admin publishes it. `upload` is refused here.
5. Use only the packages the app already has. Ask before adding one: a chat's sandbox can't install packages that
   aren't on npm, and the app's bundle carries everything it imports.

Open the app's tab with `open_app` once it has one, and when the developer asks to see it. Reply with what you built or
changed, and what to try in the app's tab. When they ask to publish it, or it is ready and they agree, offer it with
`offer_publish`: an owner or admin presses Publish on the app's card. Never publish it yourself.
