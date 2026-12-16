# One studio screen for plain and code chats

Team app only. Planned 2026-12-15, not built.

A plain chat in the studio gets the same screen as a code chat: the bar, the chat, the details on the right and
the tabs beside it. It offers only the tabs a chat that changes nothing can use.

## Decisions

- **One screen.** The shell (bar, chat, details, tabs, as `WorkStudioLayout` + `StudioBar` + `StudioPane` arrange
  them now) is one component with slots. A code chat fills the chat slot with `AgentWorkerChat`, a plain chat with
  `PlainChatConversation`. The screen never asks which kind it is: it renders what its hook returns.
- **A studio subject, not a new chat target.** `ChatTarget` stays what runs and the code API speak (task or
  session; thirteen endpoint files branch on it). The studio shell keys on a `StudioSubject`:
  `{ kind: 'task' | 'session' | 'chat', id, projectId, target: ChatTarget | null }`. The studio store, the tab
  keys, repeated tabs, the side, the launcher and the "+" panel key on `subject.id`, so a plain chat keeps its own
  tabs and view as a code chat does.
- **One table of pages per kind.** `studioPagesFor(kind)` replaces `studioPagesFor(isTicket)`:

  | Page | Ticket | Code chat | Plain chat |
  |---|---|---|---|
  | Tickets, Artifacts, Security, Infrastructures | – | ✓ | ✓ |
  | Code | ✓ | ✓ | ✓ read-only, the default branch |
  | Changes, Test cases, Reviews, Code review, Previews, Go live | ✓ | ✓ | – |

- **Code in a plain chat** reads the repository's default branch through the codebase explorer's project source
  (`{ projectId }`, which exists): no changes marked, no editing, no line comments. Files and folders can still be
  dragged into the chat.
- **Tickets in a plain chat** open straight on the project's sprints; there is no "this chat's tickets" section.
- **Picks from a tab** (a ticket, a threat, log lines) go into the plain chat: they wait above its box, as
  attachments, for the person to ask about. Working on one in code stays the agent's offer of a code chat.
- **Details for a plain chat**: when and by whom it was started, what it worked on (the artifacts it wrote, through
  the details' chat work section), the code chats started from it, and its connectors. Branch, pull request,
  machine and changes are a code chat's alone.
- **The bar** is the same: title, way back, the details and tabs switches. A plain chat shows the agent at work in
  place of a run's status, and has no pull request actions.
- **Two hooks, one shape.** `useProjectStudio` stays for code chats; `usePlainChatStudio` returns the same shape
  (subject, tabs, side, details, status) without branch, pull request, test cases or machine.

## Steps

1. The shell as its own component; the code chat on it. No change in behaviour.
2. `StudioSubject`, and the page table per kind; the store, tabs and side keyed on the subject.
3. The plain chat on the shell, with its tabs: Tickets, Artifacts, Security, Infrastructures, Code read-only.
4. The plain chat's details.
5. Picks from its tabs into the plain chat's box.
