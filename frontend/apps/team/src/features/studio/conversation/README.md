# Studio conversation

The chat between a developer and a teammate in the studio: what the developer wrote, what the teammate said, the
tools it ran, and the cards it left for the developer to read or answer.

## How a turn is drawn

- `agent-turn.tsx` draws one turn of the teammate: its name, the time, then its blocks.
- `turn-segments-view.tsx` draws the blocks in order. `utils/turn-segments.ts` sorts a turn's blocks into segments.
  Each segment type has one component:

| Segment          | Component                                | What it shows                                       |
| ---------------- | ---------------------------------------- | --------------------------------------------------- |
| `prose`          | `prose-block.tsx`                        | What the teammate said, as markdown                 |
| `tools`          | `tool-lines.tsx`, `tool-lines-fold.tsx`  | The tool calls, folded into one "N steps ›" line    |
| `question`       | `question/question-card.tsx`             | A question for the developer, with options or a box |
| `server-command` | `server-command/server-command-card.tsx` | A command it asks to run on a server                |
| `preview`        | `preview-step/*`                         | Deploys, server health and preview checks           |
| `proposal`       | `agent-proposal/agent-proposal-card.tsx` | Changes it proposes to the environments             |
| `skill`          | `skill-use.tsx`, `test-cases-card.tsx`   | A skill it took up, and the test cases it wrote     |
| `cards`          | `card-list.tsx`                          | How the run ended: a pull request, or a quiet note  |
| `interrupted`    | `interrupted-line.tsx`                   | The turn was stopped                                |

- The blocks of a turn sit 16px apart (`gap="md"` in `agent-turn.tsx`).
- The developer's own messages are `owner-bubble.tsx` and `owner-message.tsx`. They are bubbles, not cards.

## The chat card pattern

Every card the teammate leaves in the chat uses the kit's chat card, in
`packages/ui-kit/src/molecules/chat-card/`. Do not draw a card with `Surface`, `Box` borders or
`RecordList`.

```
● Needs your input                    ← ChatCardNotice, only when it waits on the developer
┌──────────────────────────────────────┐
│ ⌘ Title                    ● Status │ ← header: icon, title, ChatCardStatus
│   A quiet line under the title       │ ← description
├──────────────────────────────────────┤
│ A row                                │ ← ChatCardRow, a hairline above each
├──────────────────────────────────────┤
│ Another row                          │
│                  [Decline] [Confirm] │ ← footer: ChatCardAction pills, to the right
└──────────────────────────────────────┘
```

### The parts

| Part             | Use it for                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| `ChatCard`       | The card. Props: `icon`, `title`, `status`, `description`, `notice`, `footer`, `isWide`          |
| `ChatCardRow`    | Each section under the header. Flush to the edges, a hairline above. Takes any `Flex` prop       |
| `ChatCardStatus` | How the card stands, at the header's end: a dot and a few words ("Live", "Failed")               |
| `ChatCardNotice` | The pill above the card: "Needs your input" (amber, pulsing) or "Answered" (`intent="success"`)  |
| `ChatCardAction` | A footer button: a small pill. Quiet by default, `variant="primary"` for the one that goes ahead |

### The rules

- **Width.** A card is as wide as its content, from 300px to 560px. Use `isWide` only when it holds a log or
  output that needs the room: a failed deploy, a finished command.
- **Header.** The header says what the card is about in one line, in normal case. Put the reason or the context in
  `description`, not in a row.
- **Status.** Use `ChatCardStatus` at the header's end, in sentence case. Never an all-caps or monospace badge.
  Hide it while the card waits on the developer: the notice says that instead.
- **Waiting.** When the card needs the developer, pass `notice={<ChatCardNotice label="Needs your input" />}`. Do
  not highlight the card's border.
- **Rows.** One `ChatCardRow` per section. No boxes inside the card: a list is rows, a choice is a radio row
  (`components/tiles/radio-row.tsx`), a log sits in one row.
- **Actions.** Put buttons in `footer` as `ChatCardAction`. The decline action stays quiet; the one that goes
  ahead is `variant="primary"`. `chat-card/confirm-actions.tsx` is the Decline and Confirm pair.
- **Keys.** An action that a key also sends shows the keys on its pill (`question/send-pill.tsx`, ⌘↵).
- **Type.** Title 13.5px `ink`. Description and secondary text 12.5px `ink.muted`. Faint details `ink.faint`.
- **Endings.** How a run stopped short is a quiet line (`run-note.tsx`), not a card.

### Example

```tsx
<ChatCard
  icon={Terminal}
  title="Run on the server"
  status={!isWaiting && <ChatCardStatus label="Done" intent="success" />}
  description={ask.why}
  notice={isWaiting && <ChatCardNotice label="Needs your input" />}
  footer={isWaiting && <ConfirmActions confirmLabel="Allow and run" … />}
>
  <ChatCardRow>
    <CopyableCode code={ask.command} label="Copy the command" />
  </ChatCardRow>
</ChatCard>
```

### The question card

The question card is the reference for the pattern:

- `notice` is "Needs your input", then "Answered".
- One question shows at a time: its tag and words are the `title`. With several, "‹ 1 of N ›" is the `status`, and the answered card pages the same way.
- Each option is a radio row. "(Recommended)" is muted text after the label, and the expand icon shows on hover. It opens the option whole in the kit `Dialog`: the name with a Recommended badge, the description, the preview; no footer.
- The last row is "Other", which opens a box to answer in your own words; a note box sits under the options.
- The footer is Skip, then one pill: "Next ⌘↵" until the last question, then "Submit answers ⌘↵". ⌘↵ (Ctrl+Enter off a Mac) does what the pill does.

## Cards outside this folder

The same kit card draws the tool cards in the side panel and other chats:

- `packages/common/src/tool-cards/components/tool-card-frame.tsx` wraps it for tool calls (`title`, `state`,
  `description`, `footer`). The hiring assistant's cards and the document writing cards use it.
- `features/studio-panel/components/studio-offer-card.tsx` is the "This needs the studio" card.
- `qa/components/qa/qa-checklist-card.tsx` is the test cases card, wide, with the case list under its rows.
- The kit's `CanvasCard` and `CanvasFailed` are a generated view and one that could not be drawn.
- `packages/common/src/sprint-review/components/sprint-review-card.tsx` is the sprint review card in the user app.
- `apps/user/src/shared/components/plan-card/plan-bubble.tsx` is the development plan an interview ends with.

## Seeing the cards in the probe

Run the team app's probe on :5176 and open a chat with `probe.html?path=…`:

| Chat                                                                                          | Cards                                           |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `/ledger/projects/ledger-app/studio/session-preview`                                          | Preview check, server health, deploys, proposal |
| `/ledger/projects/ledger-app/studio/session-bank-feed`                                        | A question with options                         |
| `/ledger/projects/ledger-app/studio/session-memory`                                           | Run on the server                               |
| `/ledger/projects/ledger-app/studio/session-django`                                           | Tool steps and the pull request card            |
| `/ledger/projects/ledger-app/studio/session-invoice-pdf`                                      | The test cases card                             |
| `/ledger/projects/ledger-app/sprint-studio/s8`, panel chat "Why did the staging deploy fail?" | Tool cards, the studio offer, canvases          |

The user app has no probe: to see its sprint review and plan cards, mount them on a temporary page of its dev server, and delete the page after.
