# Each Flow stage's queue

Status: built. The code is `StageQueue` (`apps/sprints/flow/services/stage_queue.py`) and `StageQueueEntry`. The
architecture is drawn on the whiteboard
[Flow stage queue architecture](https://claude.ai/artifact/WD18a87cnFU6Ysg7D9rAdt).

Every Flow stage keeps a queue of the tickets waiting to come in. When a stage is full, it holds the ticket in its
queue instead of only refusing the move. When a ticket leaves, the stage lets the next one in. How a move is made
doesn't change: the stage handles its own waiting line.

## Why

Before the queue, a move a full stage refused was forgotten, unless it was one of the forward moves a pull retried (`PullPastReview`,
`PullPastTest`, `PullApproved`). So:

- a person dragging a card back into a full stage was refused, and nothing made the move later, though
  [flow-automation.md](flow-automation.md) says it "waits for room";
- an agent's own move into a full stage is refused too. The tester that found a defect on BACKLOG-008 could not send
  it back to Build while its owner had tickets waiting in Deploy, so it handed the ticket back;
- the pulls that retry held moves work them out again from the board each time, so the order they were asked in is
  lost.

## What stays the same

How a move is made. `FlowMover.move` sends the move through `FlowMachine`, which runs the target stage's rules
(`StageRegistry.check`), then the actions of the stage it leaves and the stage it enters, and the status is saved.

Each stage's rules stay as they are. Six stages check room with `StageHasRoom` against their limit: Plan, Specs,
Build, Review, Test and Deploy. Build also has `OwnerHasShare`: an owner may have only 2 tickets waiting in Deploy
before they start another. `OverLimit` still lets urgent work, and moves Flow itself forces, in over a limit.

## Every stage keeps a queue

The queue lives in `BaseStage`, so every stage has one. A stage with no limit (Backlog, Done, Maintain, Draft,
Cancelled) is never full, so its queue stays empty. If one of them gets a limit, it queues the same way.

`BaseStage.queue(project)` gives the stage's queue, a `StageQueue`:

- `hold(task)`: puts the ticket in the stage's queue, with the move that was asked;
- `admit()`: lets waiting tickets in, in order, while there is room;
- `place_of(task)`: where a ticket stands in the queue.

Only a move somebody asked for is held (`set_task_status(holds=True)`): a person's, an agent's, or the work moving
on by itself. The stage letting a ticket in, and Flow's own pulls, hold nothing.

## A queue entry

`StageQueueEntry`:

- the ticket, and the stage it waits to enter;
- the move that was asked: who asked (a person, or an agent and the turn it asked in), whether Flow forced it,
  whether it is urgent;
- when it was asked;
- its state, in `models/enums/`: waiting, admitted or dropped, with why it was dropped.

A ticket waits in one queue at most. A new move asked for replaces its entry.

## Holding a ticket

A stage holds a ticket when one of its room rules refuses it: `StageHasRoom` (`StageFull`), or Build's
`OwnerHasShare`, which gets its own error class for this. Any other refusal, such as a spec not approved or a check not
passed, fails at once, as today, and holds nothing.

A refused move's database transaction is rolled back, so the entry can't be written inside it. It is written just
after, where a move is asked: `TaskStatusChanges.set_task_status` and `TaskStageRouter`. That is a thin wrapper around
the move, not a change to it.

The caller is told where the ticket stands, as in "Waiting for room in Build, 2nd in line". An agent's move tool
passes that on, so the agent knows its move waits and does not hand the ticket back.

## The queue's order

1. Tickets that are not blocked, urgent first, then oldest.
2. Blocked tickets at the bottom, passed over while they are blocked.

A blocked ticket keeps its entry while it waits to be unblocked. Once unblocked, it takes its place again by urgency
and when it was asked, so it doesn't lose its turn for having been blocked.

## Letting the next ticket in

When a ticket leaves a stage, that stage admits the next ticket from its queue once the move commits. Admitting is an
ordinary `FlowMover.move` with the move that was asked, under the board's lock, so all the stage's rules run again:

- still no room: the ticket stays waiting;
- refused for another reason now: its entry is dropped, and whoever asked is told why, with a notification
  (`flow_wait_ended`);
- let in: the entry is marked admitted, and the stage's entering actions run as for any move.

Before the move, the entry and the ticket are read again under the lock (`StageQueueAdmission`). The wait ends,
without the move, when:

- the entry was cancelled or replaced since the queue was read;
- the ticket is no longer where the move was asked from;
- whoever asked can no longer reach the project: not a member, nor an owner or admin of its team workspace. The
  move is made as them, never as somebody else;
- an approval asked for the move, and that part is no longer approved, or the project no longer moves a ticket on
  once it is approved;
- the move was forced past the checks (the work moving on by itself) and those checks no longer pass on the ticket
  as it is now: a new commit or failing CI while it waited.

Holding and cancelling take the same lock, and a ticket is held only while it is still where the refused move was
made from.

Room can also open without a ticket leaving the stage itself. A ticket leaving Deploy frees an owner's share, so it
also wakes Build's queue. A raised limit frees room too. The 5-minute job (`sprints-flow-auto-pull`) wakes every
stage's queue, to make up any wake lost on the way.

## Dropping an entry

An entry is dropped when:

- the ticket is moved some other way, cancelled or deleted. Being blocked doesn't drop it;
- the person cancels it from the card;
- a rule other than room refuses it when the stage comes to admit it.

## The pulls

`PullPastReview`, `PullPastTest` and `PullApproved` go: the moves they retry are already held in the stage's queue.
`PullIntoBuild` and `PullIntoPlan` stay, because they start new work when a project's settings ask for it.

## On the board

- The card shows "Waiting for Build · 2nd", with Cancel, or "Waiting for Build once unblocked".
- The ticket drawer says the same, and who asked.
- The stage header counts the tickets waiting to come in.
- All of it is live over the board's websocket, like other ticket changes.

## Tests

- For each limited stage: a move into it when full waits, and is admitted in order once a ticket leaves.
- An owner's-share refusal waits in Build's queue, and a ticket leaving Deploy lets it in.
- A blocked ticket's entry sits at the bottom, is passed over, and takes its place again once unblocked.
- An entry is dropped when the ticket moves some other way, and when a rule other than room now refuses it.
- Other refusals hold nothing.
- A tester's move back to Build waits instead of handing the ticket back.
- The removed pulls' tests move to the stage queue's.

## Alternatives not taken

- **One queue every move goes through.** It removes room checks from the stages, but changes how every move is made.
- **A queue only for moves a full stage turns away, outside the stages.** It keeps a separate place that has to know
  about every stage's room, as the pulls do today.

## Upgrading

Migration `0129_stage_queue_backfill` runs once (`StageQueueBackfill`). It puts in a queue the tickets the retries
the queues replaced would still have moved:

- a ticket approved since it entered Plan or Specs, on a project that moves tickets on once approved, waits for the
  next stage as its approver's move;
- a ticket whose review and CI passed in Review, or whose test cases passed in Test, waits as the check's move.

A ticket a person dragged into a full stage before the upgrade was never owed a retry, so it needs asking again.

