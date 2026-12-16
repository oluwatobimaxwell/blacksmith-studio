# The ticket's coordinator

**Status:** building · **Scope:** the studio's conversation on teammate-worked tickets

When the owner writes on a ticket without picking anyone, Adaeze (EM) reads it
against the conversation and where the ticket stands, and answers it, hands the
work on, or asks the agent who knows.

```
message ─→ picked or @named? ──yes──→ that agent, as today
              │ no
              ↓
         Adaeze: context + the pull request's diff
              │
   ┌──────────┼─────────────────┐
 answers   hand_over(agent)    ask(agent, question)
 herself   work: wakes them,   running: into their session
           or into their       idle: a read-only session in the
           running session     ticket's sandbox, at its branch
                               ↓
                               their answer, as their own turn
```

## Decisions

- **Adaeze is a normal agent turn,** not a sandbox run: the context from
  `CoordinatorContext` (who is on the ticket, the last 20 things said and done,
  where it stands) and the pull request's diff. Most questions are answered
  from that, fast and cheap.
- **She never guesses about code.** What the record and the diff do not say,
  she asks the agent who wrote it.
- **Two tools, and nothing else she can do:**
  - `hand_over(agent, note)`: work for an agent. The owner's words go
    verbatim, with her note when the conversation adds something. Delivered by
    `TaskMessageService.post`, which wakes the agent or reaches its running
    session; the new session starts with the whole story (`TicketHistory`).
  - `ask(agent, question)`: a question for an agent. Into its running session
    when it is working; otherwise an `answer` run, a read-only session in the
    ticket's sandbox at its branch, which cannot change it and leaves the flow
    where it was. The answer shows as that agent's own turn; Adaeze says she
    asked and does not wait.
- **She does not decide for the owner:** no accepting, sending back or marking
  cases. She points to where it is done.
- **Only agents on this ticket:** the teammate, Lars, and Farah when QA is on.
- **Picking someone, or an `@name`, bypasses her,** as today.
- **Behind a project setting, off by default,** until it is measured. Billed to
  the project's organisation as `ticket_coordinator`; no credit, the picker
  opens instead.

## Shape

- `TaskMessage` gains `author_agent_slug`: her replies, and an asked agent's
  answer, are messages in the conversation.
- `apps/sprints/services/task_work/coordinator/`: the context, her prompt, her
  two tools, and the turn that runs them, beside the rest of the ticket's work. The sandbox half of `ask` goes in
  `services/developer`, like every other sandbox session.
- An `answer` run kind and step, on the QA step's read-only sandbox session.

## Build order

1. Farah as a recipient, with her wake path. **Done.**
2. The coordinator's context. **Done.**
3. Adaeze: her turn, `hand_over`, and `ask` into a running session.
4. `ask` of an idle agent: the `answer` run in the ticket's sandbox.
5. The studio: "Anyone on the ticket", her turns, "passed this to", "asked".
6. Resuming an agent's own session for its follow-ups and answers, where its
   transcript still exists.

## Later

- **Jev for the routing half,** if a single decision step is split out.
