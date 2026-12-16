# Plain chats draw the code chat's conversation

Team app only. Planned 2026-12-15, not built.

## Goal

A plain chat and a code chat look and behave alike: the same turns, owner bubbles, tool lines, cards, composer and
empty state. Only what a plain chat cannot do is left out (branch, pull request, test cases, server commands, previews,
stop/interrupt of a sandbox run).

## Where they differ today

| | Code chat | Plain chat |
| --- | --- | --- |
| Record | `ProjectSession`: `TaskRun`s and `TaskMessage`s | `Conversation` (ai app): messages with content blocks |
| Live | run channel: lines, typing, run state | conversation channel: message and stream events |
| Drawn by | `features/studio/conversation` (`Conversation`, `TimelineEntry`, `AgentTurn`) | kit `Conversation` via common `ConversationScreen` |
| Composer | `StudioComposer` (skills, quick actions, base branch, stop) | kit composer (attachments, chips) |
| Tool cards | artifact, question, plan, preview, proposal steps | common tool cards + the studio offer card |

The backends stay as they are. The change is in the team app's frontend: one drawing, two sources.

## Design

Three layers, each with one owner.

1. **Thread model** (`features/studio/conversation/utils/timeline-types.ts`), made source-free:
   - `TurnItem` says how the turn stands (`setting-up`, `replying`, `done`, `stopped`) and who speaks, instead of
     carrying a `TaskRun`. Run-only blocks (`pull-request`, `outcome`, `qa-checklist`) keep their run inside the block.
   - A sent message is a `SentMessage` (`id`, author, body, attachments, sent at, failed), not a `TaskMessage`.
   - New blocks only where a plain chat has something the code chat lacks: `offer` (the studio offer card) and
     `card` (a common tool card, drawn by its view).
2. **Sources**, each turning its records into the thread model:
   - `useSessionThread`: today's `useTimeline` and `buildSettledTimeline`, mapping runs and task messages.
   - `usePlainChatThread`: a conversation's messages through `buildConversationTimeline` (pure, in `utils/`): user
     messages become sent messages; an assistant message becomes a turn; `text` blocks become prose, `tool_use` with
     its `tool_result` becomes a work step (`tool → StepKind` table in `utils/`), an artifact step, or a card. Stream
     events mark the last prose typing, as `withLiveTyping` does for runs.
3. **Surface** (`features/studio/conversation`), drawn the same for both:
   - `ChatSurface`: the thread, the composer at its foot (centred before anything is said), the empty state, header
     and footer slots. Today's `StudioChat` becomes the code chat's wrapper around it, adding its contexts
     (questions, server commands, proposals, previews).
   - `StudioComposer` takes a `ComposerState` built per source. `usePlainChatComposer` builds one for a plain chat:
     send through the conversation, attachments and the waiting chips; no skills, quick actions, base branch or stop.

`PlainChatConversation` then renders `ChatSurface` with `usePlainChatThread` and `usePlainChatComposer`, in the studio
and in the side panel alike.

## Steps

Each step ships on its own, with the app working and its specs passing.

1. **Source-free model.** Move `TurnItem` and the message item to the status/person and `SentMessage` shape; the session
   source maps into it. No visible change.
2. **Surface.** Split `ChatSurface` out of `StudioChat`; the code chat uses it. No visible change.
3. **Plain chat source.** `buildConversationTimeline`, the tool-kind table, live typing from stream events, with specs
   on real message shapes.
4. **Plain chat composer.** `usePlainChatComposer` behind `StudioComposer`, with its attached chips.
5. **Switch.** `PlainChatConversation` renders the surface; the offer and common cards become blocks. Check the studio
   and the side panel in the browser, light and dark.
6. **Delete.** Every plain-chat-only piece the switch leaves unused. Common `ConversationScreen` stays: other apps
   use it. `usePlainChatRenderer` stays too: it draws the tool cards a plain chat shows as blocks.

## Decided

- **Editing and unsending:** dropped. A plain chat behaves as a code chat does; resending a message stays.
- **Behaviour:** the look only. No predicted next message and no `/plan` for plain chats yet; a later step if wanted.
- **History:** the surface loads earlier messages as you scroll up when its source pages them. Plain chats page; code
  chats keep loading everything.
