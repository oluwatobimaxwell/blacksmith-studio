# Plain chat beside pages, code in the studio

Team app only. Decided 2026-12-08.

## Decisions

- The panel beside every project page (backlog, sprints, a sprint, docs, Security, Infrastructures, and the task,
  sprint plan and doc writing pages) is a plain chat with the agent: the app's agent framework, no Claude Code.
- A person has several plain chats per project, with a history list and New chat, like the studio's chats. Each
  message says the page it was sent from (`PageViews`), as studio messages do.
- When the work needs the code, or tools the plain chat can't reach, the agent offers the studio: a card in the chat
  with its brief and "Go to studio". Nothing is handed over by itself and the panel never turns into the studio.
- "Go to studio" (the card, or the panel header's button) starts a new studio chat that remembers the plain chat it
  came from, and goes to it. The brief waits in its composer; nothing runs until the person sends.
- The studio chat shows a card of where it came from, opening that plain chat. Its agent reads the whole plain chat
  on its first turn.

## Server

- Conversation kind `project_chat`: one per plain chat, created by the person, listed, deleted through the
  conversation endpoints. Answered by the agent kind's teammate (Maya, shown as Agent).
- A message keeps the page it was sent from (`Message.view`), spoken to the agent as a note before it.
- `offer_studio` replaces `start_code_session` in project chats: it hands nothing over, only returns the brief the
  card shows.
- `ProjectSession.origin_conversation`: set when a studio chat is started from a plain chat; its first prompt
  carries that chat's transcript.

## Steps

1. Server: the kind, `Message.view`, `offer_studio`, `origin_conversation` and the first prompt.
2. Panel: the plain chat with history, page views, the offer card, Go to studio.
3. Studio: the origin card.
1–3 built (288298d60, 4cb48e557).

4. Writing pages (built): the task, sprint plan and doc pages use the shared chat; their writing tools follow the page the
   message is sent from rather than the conversation's kind.
   - Views `task_writing` (sprint, task?), `sprint_writing` (sprint), `doc_writing` (doc). Every project teammate has
     the writing tools in a plain chat; they refuse unless the person's latest message came from that editor.
   - Each write names the view it is for; an editor puts in only writes for its own view, so one chat's history never
     lands in another task.
   - The plain chat's prompt adds how to write the open document when the latest message came from an editor.
   - The task/sprint/doc threads (`task_document`, `sprint_studio`, `doc_document`) are no longer opened; the kinds
     stay for old rows. The doc scope on conversations and a new task's thread hand-over are gone.
