# Docs, infrastructures and security in the studio

**Status:** agreed 2026-12-09; Security and Artifacts tabs built, Infrastructures next. Replaces the 2026-12-07 "balanced" plan.

## Decision

Docs, Infrastructures and Security each get a studio tab that works like Tickets: browse the project's items, see the
ones this chat touched, open one whole in the tab, and hand it to the chat. Nobody leaves the studio to read or act on
them. The rail pages stay where they are, unchanged.

Each tab mounts the components its page already uses. No second version of a page.

## The pattern (from Tickets)

- **Two views** (`ViewTabs`): the project's items, and this chat's.
- **A list, then one item whole**, under the `BackBar` back to the list.
- **"Add to chat"** puts the item in the composer as a chip, sent with the next message.
- **Kept with the chat's view** in the studio store: the view shown, and the open item.
- **No links out** to the rail pages: everything is done in the tab (removed 2026-12-09).

## Tabs

| Tab | Group | The project's | This chat's | One item | Chip |
|---|---|---|---|---|---|
| **Artifacts** | Work | Written docs and the repository's, searchable, as the Docs sidebar lists them | Docs the agent wrote or read in this chat | Read, and edit in place as the Docs page does | `doc-ref` (new) |
| **Security** | Check | The scanner (grade, Scan now, the radar), then To fix, Fixed and Muted by how bad, narrowed to the place picked on the radar | Threats handed to it in its messages (scans read only the default branch) | The finding and its fix: mute, ticket, add to chat | `threat-ref` (exists) |
| **Infrastructures** | Ship | Environments by kind: where each deploys, its servers, what it overrides | The environment this chat's branch deploys to | The environment, as its page shows it | `env-ref` (new) |

Go live stays as it is: the branch on an environment of its own. Infrastructures is where the project's environments
run.

All three are offered in every codebase chat, as Tickets is; a ticket's own studio does not offer them.

## Changes the agent makes

Changes from a chat go through what exists: docs through the doc tools, mutes and tickets through the security tools
(added to studio chats), and environment changes through proposals the person confirms, never applied directly. Each
change shows as a card in the chat that opens the item in its tab.

## Not doing

- Moving or removing the rail pages.
- The infrastructures overview in the tab: it stays on its page.

## Order

1. Security tab: built 2026-12-09, shared code in `features/security`.
2. Artifacts tab, built 2026-12-09: the artifact open beside a resizable list, shared code in `features/docs` (the Docs area, renamed in copy 2026-12-09: Artifacts, each an artifact; code, API and routes keep `docs`). Chips reuse the existing `DocRef`; chips and sent artifacts open in the tab; edited in place; a new one written by the chat's teammate with `/write-artifact`.
3. Infrastructures tab, with `env-ref`.
4. Cards for the agent's changes, opening the tabs. Artifacts done 2026-12-09: one card per artifact in a turn; a new
   artifact's id is read from the tool's answer text (a structured id is deferred).
