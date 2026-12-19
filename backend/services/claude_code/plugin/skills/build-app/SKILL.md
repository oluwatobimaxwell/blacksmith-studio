---
name: build-app
description: Build or change the Blacksmith Studio app this chat works on, from what the developer asks.
---

A Studio app adds tabs, tools and cards to Studio. This chat works on one app, in its working folder.

1. If the folder has no `manifest.json`, make the app there:
   `blacksmith-apps init . --id <team>.<app-name> --name "<App name>"`, with lower-case words in the id
   (`acme.roadmap`). Ask for the name if the developer gave none.
2. Read the app's `AGENTS.md` before changing anything, and follow it: it says how an app is put together, how screens
   call Studio and which components to use.
3. Build what was asked.
4. Don't run `blacksmith-apps dev`, `bundle` or `upload`: Studio runs the app from this chat and shows it in its tab,
   updated on every save, keeps its code, and an admin publishes it.
5. Use only the packages the app already has. Ask before adding one: a chat's sandbox can't install packages that
   aren't on npm, and the app's bundle carries everything it imports.

Reply with what you built or changed, and what to try in the app's tab.
