# Native questions in the studio

Questions and plan mode: built 2026-12-09, uncommitted; tried live in the studio 2026-12-09 (card, typed and skipped answers, /plan sent back then approved, several questions as a carousel).

The studio's agent asks the developer the way Claude Code does: it calls Claude Code's own `AskUserQuestion` tool. The developer answers on a card in the chat, and the agent carries on in the same turn with the answer. Every other tool keeps running without asking, as now.

## What we checked

These were run in the dev sandbox against the Claude Code the runner ships (2.1.337) and the Agent SDK, with a `can_use_tool` callback:

- **`dontAsk`, our mode today:** Claude Code refuses `AskUserQuestion` itself ("denied because Claude Code is running in don't ask mode"), and the callback is never called. This is why the agent asks in text.
- **`default` and `bypassPermissions`:** `AskUserQuestion` always reaches the callback, even under `bypassPermissions`, because it needs a person. It is the one tool that still waits when everything else is approved. Tools in `allowed_tools` are approved without reaching the callback.
- **What the call holds:** `questions`, one to four. Each has:
  - `question`
  - `header`: a short chip
  - `multiSelect`
  - `options`: two to four, each with a `label`, a `description`, and an optional `preview` holding a mockup or code to compare
- **The answer** is the callback's `PermissionResultAllow(updated_input={**input, 'answers': {...}, 'annotations': {...}})`:
  - `answers` maps each question to its label, the labels joined by ", " for multi-select, or the developer's own words.
  - `annotations` maps a question to `{notes}`.
- **Claude Code writes the result itself**, for example: `The user answered: "Which colour?"="Something else: purple" notes: Keep it subtle., "Which toppings?"="Cheese, Ham". Read the answers carefully …`. The agent continues the same turn.

## Decisions

- **Mode.** The runner moves from `dontAsk` to `default`, with a `can_use_tool` callback:
  - `AskUserQuestion`: wait for the developer, then allow with their answers.
  - Anything else: deny with the message `dontAsk` gave, so what a mode may do is unchanged.
  - `allowed_tools` and the `CommandGuard` hooks stay as they are.
  - Not `bypassPermissions`: the read-only modes rely on calls outside their list being refused.
- **The turn waits on the question.** No new turn starts. A tool call stays open until the developer answers, the reply is stopped, or the session ends.
- **The card shows the call as Claude Code does:**
  - Every question of one call on one card, each under its header chip.
  - Radio rows, or checkboxes for multi-select, with the description under each label.
  - A typed "Other" answer, and a notes field per question.
  - An option's `preview` shown beside the options in a monospace box.
  - One "Submit answers ⌘↵".
  - "(Recommended)" is part of the label, as the agent writes it; the card does not add it.
- **Typing in the composer while a question is open** answers it in the developer's own words: each open question's answer is that message. Files and tickets sent with it go in as usual.
- **Declining.** The card has "Skip". It denies the call with "The developer chose not to answer. Ask in your reply instead, or go on with what you would choose." Stop or ending the session denies it with "The developer stopped the reply." and interrupts.
- **No one to ask.** One-shot runs (code review, QA writing, wrap-up, scheduled work) deny `AskUserQuestion` with "No one is here to answer. Decide, and say what you chose and why." The tool stays listed, so the agent learns this at once instead of guessing.
- **`ask_developer` is retired.** Choosing among options is `AskUserQuestion`. In the teach style, a piece for the developer to write is said in the reply, which ends the turn: what it must do, where it goes, its signature in a code block. The developer replies with their code, as in Claude Code. The write card, `WriteAnswer` and `ask_developer`'s server tool go.
- **Plan approval (`ExitPlanMode`):** see Plan mode below. Outside `/plan`, and in one-shot runs, the callback denies it with "Plan mode is not used here."

## Steps

1. **Runner.**
   - `permission_mode='default'`, with a `QuestionGate` as `can_use_tool`. The gate asks for `AskUserQuestion` and denies the rest.
   - `Session` holds the open question per `tool_use_id`, as a future.
   - `POST /run/answer` (session, `tool_use_id`, answers, annotations, or skip) resolves it.
   - `Session.put` gives a message to the open question rather than the queue.
   - `interrupted` and `ending` deny it.
   - The heartbeat goes on while it waits.
   - Check that a question left open for an hour still answers. If the CLI cuts a long wait, note the limit here.
2. **Events.**
   - `events.py` sends an `AskUserQuestion` tool call whole as the `ask` card. Claude Code names the tool `AskUserQuestion`; it is not an `mcp__` name.
   - A new `asking` event says a question is open, and a matching one says it was answered, so the chat shows "Needs your input" while the run is otherwise busy.
3. **Backend.**
   - The trail keeps the call and, once answered, the answers and notes, so a reload shows the card answered.
   - The answer endpoint takes only an answer that fits the call waiting (answers for a question; an approval or a note for a plan; a skip for either), read off the trail.
   - Answers given on cards go into the chat history a later session is told, as the developer's words.
   - `AskedQuestion.as_text` reads the native shape for chat history.
   - Answering forwards to the run's runner through `/run/answer`, beside `/run/input`.
   - The developer's composer message while a question is open goes the same way.
   - One-shot runs get the "no one to answer" gate.
4. **Frontend.**
   - The question card takes the native shape: header chips, multi-select, descriptions, previews, Other, notes, Submit and Skip.
   - The composer, while a question is open, says its message answers it.
   - An answered card shows each question's answer and notes.
5. **Prompts.**
   - The studio agent's prompt: when the developer must decide, ask with `AskUserQuestion`, never in text, with the option you would take first and "(Recommended)" after its label.
   - The skills that ask name it: `/create-pr` (one pull request or one per ticket), and the review question in `request_review` and `set_task_status`.
   - The teach style is reworded, and `ask_developer` is removed with its card and tests.
6. **Probe and checks.**
   - The probe gets a chat with an open question with several questions and a preview, one answered with notes, and one skipped.
   - Runner tests for the gate: allow with answers, a composer message as the answer, skip, stop, end, and other tools denied.
   - Backend tests for keeping and reading the answers.
   - Card specs.

## Plan mode

`/plan` today is our own skill: a prompt saying "do not change any file". Nothing enforces it, and `ExitPlanMode` is refused. This part makes `/plan` Claude Code's own plan mode.

### What we checked

Run in the dev sandbox (SDK 0.2.190, CLI 2.1.337), with our pre-allowed tools and one in-process MCP tool standing in for `blacksmith`:

- **The mode switches on an open session.** `client.set_permission_mode('plan')` before a message puts that turn in plan mode. Calling `set_permission_mode('default')` from inside the callback, as a task, works: the same reply goes on in normal mode.
- **Plan mode overrides `allowed_tools` for edits and MCP tools.** `Write` and the MCP tool, both pre-allowed, reached the callback instead of running.
- **It does not stop pre-allowed `Bash`.** `touch made-by-bash` ran while planning. Plan mode alone is not read-only for us.
- **The agent writes its plan to Claude Code's own plan file** (`~/.claude/plans/<name>.md`), which plan mode allows, then calls `ExitPlanMode` with the plan as markdown. `ExitPlanMode` is a deferred tool: the agent loads it with `ToolSearch` first, on its own.
- **Approve:** allowing `ExitPlanMode` returns "User has approved your plan. You can now start coding." The agent then built in the same reply.
- **Send back:** denying it with a note returns the note as the tool's error. The agent revised the plan file and called `ExitPlanMode` again with the new plan.

### Decisions

- **`/plan` turns plan mode on for that message.** The runner reads the command off the message itself (`PlanCommand`), takes it out, and calls `set_permission_mode('plan')` before the turn; nothing else carries the mode. The `plan` skill is retired; the command stays, and its text is what the developer wants planned.
- **The plan waits on the developer, like a question.** `ExitPlanMode` opens a plan card through the same open-question code. The reply waits, and the wait does not count toward the reply's time.
  - **Approve:** allow the call, switch the session back to `default`, and the agent builds in the same reply.
  - **Keep planning, with a note:** deny the call with the note; the agent revises and asks again.
  - **Skip, stop or end:** as for a question.
  - **A message from the composer** while a plan waits is a "keep planning" note.
- **Read-only while planning is ours to enforce where plan mode does not.**
  - `Bash`: `CommandGuard` already runs as a `PreToolUse` hook on every command. While planning, it refuses commands outside a read-only list (`ls`, `cat`, `head`, `tail`, `wc`, `grep`, `rg`, `find`, `tree`, `git status|log|diff|show|branch`) with "You are planning: change nothing until the plan is approved."
  - Edits and MCP tools reach the gate. While planning, the gate denies edits with the same sentence, allows `blacksmith` tools that only read, and denies the rest.
  - `blacksmith` tools gain a read-only flag, declared on each tool; the gate reads it from the tool list the runner already has.
- **One-shot runs never plan.** Their `ExitPlanMode` is denied as now.

### Steps

1. **Runner:** the persistent session reads `/plan` off the message, sets the mode before the turn and back to `default` on approval or at the turn's end; the gate handles `ExitPlanMode` (open, approve, send back) and the planning refusals; `CommandGuard` takes the planning state; the decision rides the `answered` event, as a question's answer does.
2. **Studio tools:** a read-only flag on every `blacksmith` tool, and a test that each declares it.
3. **Backend:** the trail keeps the plan (`plan` step, ref = the call), the decision, and a `planning` step (`{on}`) the runner sends as planning starts and stops, which the composer's marker reads; a decide endpoint (`approve`, or `note`) through the same answers store and `/run/answer`.
4. **Frontend:** a plan card (the plan as markdown, Approve, Keep planning with a note box, Skip), a "Planning" marker on the composer while the turn is in plan mode, and the composer hint while a plan waits.
5. **Prompts:** the chat prompt says plans are approved on the card, never in text.
6. **Tests and a probe:** a plan waiting, approved, and sent back with a note.

