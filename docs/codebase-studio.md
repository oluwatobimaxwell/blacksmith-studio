# Codebase studio

A studio on the project's code with no ticket: the person chats with a teammate who changes the code on the chat's own branch. Everything the ticket studio has, except the task description.

## Decisions

- **Who:** project admins and managers (`can_manage_project`). The Codebase button opens the studio for them and the read-only explorer for everyone else.
- **Chats:** many per person per project, like Deployments' DevOps chat: each has its own branch, a history to reopen or delete, and New chat.
- **Teammate:** picked per chat, Maya (Tech Lead) by default; switchable like a ticket's teammate.
- **Model:** a `ProjectSession` with `kind = code` (Deployments' chats are `kind = devops`). Runs, messages, sandboxes, pushes, test cases, design notes, design reviews and pull requests belong to a ticket or a session (`task` or `session`, one of them set; `subject_ids` reads either).
- **One studio:** the ticket studio and the codebase studio share every page, the panel, the rail and their hooks. Each takes the work as a `ChatTarget` (whose chat) or a `StudioBranch` (whose chat and its branch); `chatEndpoints`, `chatWorkEndpoints`, `chatQaEndpoints` and `chatDesignEndpoints` are the only places that choose a ticket's endpoints or a session's. The session's API mounts the ticket's own view mixins.
- **What only a ticket has:** the task description and brief, accepting and reopening it, and its stages. A chat's overview shows the chat, its design review and its pull request instead, and its pull request merges without a ticket to close first.

## Phases

1. **Foundation (done):** session kind and teammate, the code brief, history per kind, the Codebase button, and the work studio's frame on a chat.
2. **Every page (done):** Code, Changes (turns and undo), Test cases, Design (notes and verdicts), Preview, the pull request (status, checks, merge, fix checks and conflicts), the machine against GitHub and its sync, and the agent's tools for test cases, design notes, linking the pull request and the CI report.
3. **Still ticket-only:** Lars's review posted onto the pull request (`post_review`): its review rounds and verdicts are kept per ticket. In a chat, `/code-review` answers in the chat.
