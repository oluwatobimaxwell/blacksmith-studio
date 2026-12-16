# Sub-sessions

Planned, not built. A ticket handed to a codebase chat that already works one can run in a session of its own: a new
Claude Code session in the chat's sandbox, on its own branch and pull request. The agent asks first, as Claude Code
does: "Start a new session for this, or work on it here?"

Builds on [session tickets](session-tickets.md): the `SessionTicket` record is where a sub-session lives.

## Decisions

- **Same sandbox, never a new one.** One container per chat. A sub-session is a Claude Code session inside it.
- **Own branch, worktree and pull request.** Each sub-session works in its own git worktree on its own branch, cut from
  the chat's base branch, and opens its own pull request, linked to its ticket only.
- **One replies at a time.** Sub-sessions can be open together; only one replies at once and the others queue, so the
  container's 2 CPUs and 4 GB are never split between two test runs or builds.
- **A cap per chat: 3 sub-sessions**, the main one counted. Past it the agent says so and offers to work here instead.
- **Asking.** Handing a ticket to a chat that already works one asks the question in the chat, as a choice card.
  "Here" works it in the main session, as today. "New session" opens a sub-session. A chat with no ticket yet never
  asks.

## What changes

**Backend**
- `SessionTicket` gains `branch`, `github_pr_number`, `github_pr_url` and `claude_session_id`, empty when the ticket is
  worked in the main session.
- `TaskRun` and `TaskMessage` gain a nullable `session_ticket`: which sub-session they belong to; null for the main one.
- Sandbox leases: a sandbox takes one lease per sub-session, not one in all, through `SandboxService.share`, which
  leases a chat's running container beside its open leases and is already used by Lars's review of a chat's pull
  request. Sub-sessions add the cap to it. A chat's container is never removed when one lease closes.
- Worktrees: the sandbox adds one per sub-session (`/workspace/.worktrees/<id>/tree`) next to the main `job` tree,
  and removes it when the sub-session ends. The git gate grants each its own branch.
- The turn pipeline keys its inbox, heartbeat, stop, interrupt and idle end by sub-session as well as chat. A queue
  holds a sub-session's turn while another replies, as a turn waits for a machine today.
- Sandbox lifecycle: suspended and ended only when every sub-session is idle.
- Pull request linking (`SessionTickets.link_pull_request`) links a sub-session's pull request to its own ticket; the
  main session's to the tickets worked in it.

**Frontend**
- The choice card when a ticket is handed to a chat that already works one.
- The chat shows which session each turn is from; the Tickets list marks a ticket with its own session and branch.
- The details show each sub-session's branch and pull request, and which one is replying or waiting.

## Effect on the sandbox

- Claude Code itself is light: a few hundred MB per session, idle while the model thinks.
- The agent's commands are the cost: installs, tests, builds, dev servers. One replying at a time keeps them from
  competing.
- Disk: worktrees share git's objects, but each installs its own dependencies (`node_modules`, virtualenvs). Three
  sub-sessions can triple that.
- Ports: a dev server in one worktree holds its port; another sub-session's must use another.

## Phases

1. Data: the `SessionTicket` fields, `session_ticket` on runs and messages, migrations.
2. Sandbox: leases per sub-session with the cap, a worktree per sub-session, lifecycle when all are idle.
3. Turns: the pipeline keyed by sub-session, the one-at-a-time queue, pull request linking per sub-session.
4. Asking: the agent's question on a second ticket, and the choice card.
5. Frontend: sessions shown in the chat, the Tickets list and the details.

## Later

- Replies in parallel: two at once, the container sized up with them (Docker can resize a running container; a
  Kubernetes pod cannot), and the cap set per plan or workspace kind.
- Shared dependency caches across worktrees, to cut the disk each adds.
