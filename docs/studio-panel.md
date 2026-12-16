# The studio panel

The work studio, compacted into a panel beside a project page (Infrastructures, Security, the project studio), to be
opened out to the full studio later. Code: `frontend/apps/team/src/features/studio-panel`.

## Using it on a page

```tsx
<StudioPanel kind={SECURITY_CHAT}>
  <SecurityCenter projectId={projectId} />
</StudioPanel>
```

The kind (`StudioPanelKind`: `DEVOPS_CHAT`, `CODE_CHAT`, `SECURITY_CHAT`, `SPRINT_CHAT`, `SPRINTS_CHAT`, `BACKLOG_CHAT`, `DOCS_CHAT`, `TASK_CHAT`) says everything else: the server's session
kind, its skills and intros, the plain chat's subject, intro and starters, the keys its open state, mode and width are
kept under, and whether only whoever manages the project has it (`managersOnly`). Anyone else gets the page alone.
Inside the page, `useOpenStudioPanel()` brings the panel out (`null` where there is none), as the threat drag does.
The panel starts closed and is then remembered as left. `scope` keeps the plain chat with a piece of work, as the
sprint page keeps its EM chat with the sprint (`<StudioPanel kind={SPRINT_CHAT} scope={{ sprintId }}>`); a kind's
`teammateChat.role` names who answers it (the EM there, the tech lead on the backlog, the PM on the docs), else the Code chats' teammate does. A ticket's panel
(`scope={{ task }}`) is answered by whoever answers for the ticket, in its thread, and its Code is the ticket's own
studio chat (a `PanelChatSubject` from the ticket rather than from a project session), with no chats to pick among.

## Two modes

A switch in the panel's header, remembered per kind; the plain chat is the default.

- **Chat**: the teammate's ordinary conversation with the person on the project (`TeammateThreadPanel`, the app's agent
  framework, no Claude Code). It reads the project, its docs and notes, and what happened lately
  (`read_project_activity`); writes, assigns and moves tickets for whoever may direct the teammates
  (`DIRECTED_TASK_TOOLS`); and has the page's own tools its Claude Code session has, the same tool groups through
  `GroupTool` with the same words and permissions: Aleks the security findings (read, mute, fix ticket), Yusuf the
  environments, deploys, logs and server (read only).
- **Code**: the teammate's Claude Code chats (project sessions), which change the code on a branch and open pull
  requests. From the plain chat, `start_code_session` hands work over once the person agrees
  (`ProjectSessionService.hand_over`, which checks the repository and credit first): a new chat of the
  teammate's kind (`SessionKinds.for_teammate`; a code chat for anyone else) with the brief as its first message.
  It then tells the person's own channel (`project_session`, `handed_over`, with the project, kind and chat id), and
  the panel of that project and kind turns to Code on that chat, opening if it was closed (`useLiveHandOver`). From a
  ticket's thread the brief goes to the ticket's own studio chat instead (`TaskMessageService.hand_over`, kind `task`).

The panel's teammates (Aleks, Yusuf, Maya, Naledi, Adaeze) carry the chat bundle `STUDIO_CHAT_TOOLS`
(`apps/teammates/agents/__shared__/studio_tools`). An agent offers a tool name once (`BaseAgent.tools_for`), so a role's own
tool and a bundle's `directed` copy of it do not clash.

## Dropping a ticket on the panel

A row of the backlog or a sprint's list drags onto the panel (`startTaskDrag`, which brings the panel out), open or
closed, for whoever manages the project. `POST /project-sessions/task/` (`TaskToChat`) makes the ticket the dropper's
when nobody owns it, picks its teammate from its kind of work when none is on it (as "Pick for me" does), and starts a
new Code chat of the panel's kind with that teammate, where the kind lets it change hands, the ticket as its first
message; the panel turns to it. A ticket's own panel takes none. The kanban board keeps its own drag, between lanes.


## Dropping a doc on the panel

A doc drags from the Docs sidebar or list, the repository's docs too (`startDocDrag`, a `DocRef`: its id or path, title
and where it opens), onto the panel, open or closed, for anyone who has it. The panel opens on the plain chat with the
doc waiting as a chip above the box (`usePanelDocs`, kept per kind and project), and the next message names it by title,
a repository doc by its path too (`docsMessage`), for the teammate to read. The plain chat takes what waits through
`ConversationScreen`'s `composerAttached`. The PM, who answers on the Docs pages (`DOCS_CHAT`), reads the codebase for
the repository's docs (`CODEBASE_CHAT_TOOLS`).
