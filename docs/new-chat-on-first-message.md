# A new chat is made on its first message

**Status:** steps 1–2 built · **Builds on:** the studio (`pages/project-studio`), the new-chats store (`src/stores/new-chats`)

New opens an empty chat at its own address. Nothing is made until the first message is sent: then the chat is made,
the message is sent to it, and the address moves to the chat's own.

## Decisions

- **Addresses.** The bare paths are the new chats: `/studio` a new code chat, `/studio/chats` a new plain chat. On
  the first message the address is replaced with `/studio/:sessionId` or `/studio/chats/:chatId`, so Back never
  returns to an empty chat.
- **Back to the last chat is on the links, not the path.** `/studio` no longer sends on to the last chat. The rail's
  Studio link points at the person's last chat, read from the studio store, and at `/studio` when there is none.
- **The whole screen, before the chat exists.** `/studio` shows the same studio as a chat: the sidebar, the chat
  with its composer and every extra (tickets, apps, files, code and design notes, threats, logs, plan mode), the
  details and the tabs. Each part has a draft form: the thread is empty, the details say the chat starts with its first
  message, Changes is empty, Code shows the project's default branch, and the machine says it starts with the first
  message. Nothing reads or writes a session that does not exist.
- **A new chat has its id from the start.** The browser gives each project's new chat of each kind (code, plain) an
  id, kept in the new-chats store with whether it is made yet, and for a code chat the base branch and apps chosen.
  Everything keyed by a chat's id (its view, its tabs, its outbox) works on the new chat unchanged, and carries over
  when it is made. A second New while a new chat exists opens that one.
- **What is written keeps one key.** A new chat's composer text is kept under `new-code:<project>` or
  `new-plain:<project>`, whatever id the new chat has, until its first message makes it.
- **Reads wait for the chat.** Nothing is read for a new chat until it is made: chat reads go through `useChatQuery`
  and `usePlainChat`. Code shows the project's default branch.
- **The first message makes the chat.** Sending creates the session (or plain chat) with the new chat's id and what it
  carries (its base branch and apps), then sends the message with its files and chips, and replaces the address. The
  server makes a chat with the id it is given; a retry with the same id finds the same chat, and someone else's id is
  refused. If making the chat fails, the draft stays and says why. If
  the send fails after the chat is made, the chat keeps the message as unsent, as any chat does.
- **Every start goes to the draft** with what it carries waiting there, made on the first message:
  - the two New buttons, in Code and in Chat;
  - Go to studio from a plain chat: the brief in the box, the plain chat remembered;
  - a ticket's "New chat" card: the ticket in the box;
  - opening the side panel with no plain chat yet: the panel shows a new plain chat, made on its first message;
  - New app and "Make it in a chat": the app is made at once (it needs its id and home), and its chat is the draft,
    with the app chosen and its brief in the box.
- **Not changed:** a chat the agent hands over from another chat, and anything the server starts itself. Those carry
  work already under way.

## Steps

1. **Code chats** (built). `/studio`; the Studio link and the project home's links to the last chat; each part of the
   screen working on a new chat; the base branch and apps held until the first message; New in the Code sidebar.
2. **Plain chats** (built). `/studio/chats` and the side panel's new chat, shared; New in the Chat sidebar and the
   panel; the panel no longer starts a chat by itself.
3. **Carried starts.** Go to studio, a ticket's New chat, New app and "Make it in a chat" open the draft with what they
   carry. The backend makes an app without a chat (a session with apps chosen is built).
