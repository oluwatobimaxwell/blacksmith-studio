# QA in the work flow

**Status:** built · **Scope:** teammate-worked tickets

When QA is on, a passed review goes to a QA engineer before the owner. The QA
engineer writes the ticket's test cases; the owner runs them and cannot accept
until every one is marked passed.

```
handover → implement → pull request → review ─approved→ QA → owner accepts → done
                                        ↑ changes requested        │
                                        └────── fixes ←────────────┘ send back
```

## Decisions

- **Settings are per project,** beside "Requires human review": QA on or off,
  and who performs it: the task owner (default) or AI teammates (shown,
  disabled, "coming soon").
- **QA forces owner acceptance.** Someone has to mark the cases, so with QA on
  the ticket always waits for the owner, whatever "Requires human review" says.
- **The QA engineer is an AI teammate.** A `qa` run reads the ticket and the
  pull request's change in the ticket's sandbox, read-only, and writes test
  cases: a title, the steps, and the expected result. Billed under
  `qa_planning`.
- **The owner can add cases** of their own to the checklist.
- **Each case is marked Passed or Failed;** a failed case takes a one-line
  note. Marks save as they are made.
- **Accept needs every case passed,** checked on the server as well as in the
  page. On a teammate's ticket with QA on, it also needs at least one case: a
  ticket nobody wrote a case for was never tested.
- **QA is a status and a board column,** entered by the router after an approved review and left when every case
  passes or the teammate is sent more to do. See `docs/design-review.md` for the order.
- **Proof is optional** on a pass and on a failure: screenshots or
  recordings. A passed case takes it from "Add proof". Where it was tested is
  not asked: the feature's environment is assumed, and preview environments
  will make it a given.
- **Merging waits on QA too.** The studio merges only a closed ticket. The
  teammate cannot run `gh pr merge` in its sandbox. The pull request carries a
  "Blacksmith QA" commit status, pending until every case passed; GitHub
  blocks the merge wherever branch protection requires it. Posting it needs
  the App's Commit statuses permission set to write.
- **Send back is pre-filled** with the failed cases and their notes, editable,
  and starts a fixes round. That round goes through review and QA again.
- **A new round keeps the earlier cases,** adds any the new change needs, and
  clears every mark: the code under them changed.

## Shape

- `Project.qa_enabled`, `Project.qa_performed_by` (`owner` | `ai`).
- A `qa` run kind. After an approved review: `qa` when QA is on, then the
  owner; otherwise as today.
- `QaRound` on the `qa` run, holding `QaCase` rows (title, steps, expected,
  source `agent` | `owner`, mark `untested` | `passed` | `failed`, note,
  marked by, marked at).
- API: the ticket's current cases, add a case, mark a case. Accept refuses
  while any case is not passed.

## Where it shows

- **Settings:** the two QA controls in project settings.
- **Studio:** a QA node on the route ("6 of 9 tested"), the QA engineer's turn
  ending in a checklist card, a picked case in the side panel, the decision
  bar's Accept gated with "Test 3 more cases to accept".
- **Ticket page:** the teammate card says the same while cases are left.

## Build order

1. Settings: fields, serializer, the project settings controls.
2. The QA engineer: persona, `qa` run, `QaRound`/`QaCase`, the flow change,
   billing, the cases API and the accept gate, send back pre-filled.
3. The studio and ticket page: node, checklist card, side panel, decision bar,
   teammate card.

## Later

- **AI performs QA:** the QA engineer runs the cases in the sandbox and marks
  them itself. The setting and the case marks already allow for it.
