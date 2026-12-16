# What a chat worked on, in its details

A codebase chat's details panel shows what the chat touched in the studio's other tabs, a section each, once it has
touched something there. Every part of the panel updates live over realtime v2; nothing polls.

## Sections

Each appears only when it has a row. A row opens its item in that tab.

| Section | Rows | Opens |
| --- | --- | --- |
| Artifacts | Written or changed by the teammate (kept on the server); handed to the chat in a message | Artifacts tab, on the artifact |
| Infrastructures | Changes the agent proposed, with their state (a deploy is one of them); log lines handed to the chat | Infrastructures tab, on the environment a change names, else where the tab was left |
| Security | Threats handed to the chat; findings the agent muted or wrote a fix ticket for | Security tab, on the threat or finding |

## Structure

- One row and section shape for every area: `ChatWorkItem` (key, icon, label, meta, open) and `ChatWorkArea` (id,
  label, summary, items), drawn by one `ChatWorkSection` on the kit's details pieces.
- One hook per area builds its `ChatWorkArea` from the same data hooks its tab's "This chat" list reads, so a tab and
  the panel never disagree. `useChatWork(projectId, target, chat)` (the chat's timeline and proposals) returns the areas with rows; the overview maps them.
- A new area is a new hook added to `useChatWork`.

## Agent's security actions

`mute_security_findings` and `write_fix_ticket` are recorded as a `security` step, as artifact writes are: the tool
and the finding ids, never the note. The step shows in the activity log as a line ("Muted 3 findings", "Wrote a fix
ticket for 2 findings") and feeds the Security section.

## Live

| Part | Source |
| --- | --- |
| Status, pull request, branch sync, machines | Already live |
| Steps (deploys, security actions) | Already live with the run |
| Proposals | Already live (`agent_proposal`) |
| Messages (handed artifacts, threats, log lines) | Already live with the run |
| Written artifacts | Already reloads on `document` |
| Tickets | New: reloads when a ticket is added to the chat and when one of its tickets moves (`sprint`) |
| Connectors | New, sent by model signals however the change is made: `workspace_connector` on the workspace channel when a connector is added, changed, removed, or signed in or out of; `connector` on the project channel when it is turned on or off for the project |

## Out of scope

Agent actions in other areas beyond those above; history across chats.
