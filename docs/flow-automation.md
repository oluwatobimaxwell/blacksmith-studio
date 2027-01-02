# Flow automation

A Flow project can let its tickets go from Backlog to Done with no one there. Flow decides when a stage's work
happens; an agent does the work and makes the calls. Nothing in a stage is a blind program: a step that fails is
looked at by the agent doing it, who decides what to do next.

## Settings

In Flow's settings, besides the stage limits:

- **Pull into Build automatically** (exists): Specs → Build while Build has room.
- **Automatic** per stage: Plan, Specs, Test, Deploy. Build is always the teammate's. Off by default. An automatic
  Plan also pulls Backlog → Plan while Plan has room.
- A warning beside Deploy: an automatic merge goes live wherever the repo deploys on merge.

The stage limits cap the work in flight. Only an urgent ticket, and work Flow itself sends back (changes a review
asks for, a failed test case, a push after the review, a reopened ticket), go in over a limit; a person dragging a
card back waits for room like any other move. A move a full stage held up (a check passed, or an intent or spec
approved with "move on when approved" or an automatic stage) is made once that stage has room, on every Flow project.
A credit cap comes later. [flow-stage-queue.md](flow-stage-queue.md) plans a queue in each stage, so a move a full
stage turns away, a card dragged back included, waits its turn.

## Who is asked

Every automatic ticket has a human owner: the ticket's assignee (`assignee_user`). A ticket without one is never
pulled or moved automatically; the board says it needs an assignee. The owner gets every question an agent cannot
answer and the shipped notice. The teammate (`assignee_agent_slug`) is who writes the code, as today.

## A stage's agent

When a ticket enters an automatic stage, Flow hands it to the stage's agent with one goal, and only that stage's
tools. Flow's rules hold for everything the agent does (limits, the review on the latest push, CI, the merge rules):
the tools refuse what Flow would refuse, and say why.

| Stage | Agent | Goal | Moves the ticket |
|---|---|---|---|
| Plan | Reviewer | Approve the intent the planner wrote, or tell the planner what is missing | To Specs once approved |
| Specs | Reviewer | The same for the spec, read against the code | To Build once approved |
| Build | Teammate | Write the change on the ticket's branch (exists) | To Review when it asks for review |
| Review | Reviewer | Review the latest commit; CI runs on it | To Test once the review approves and CI passes (to Deploy with no test cases); changes asked for back to Build |
| Test | Tester | Run the ticket's test cases on its preview; pass or fail each with what it saw | To Deploy once every case passes; failures back to Build; a new push back to Review |
| Deploy | Releaser | Check the review, CI and tests on the latest push, then merge | To Done once merged |

The reviewer reuses the code review's agent. The tester and the releaser are new: each is a goal and a few tools on
the studio agent, not a pipeline.

## The reviewer

- Where it reads is `CODE_REVIEW_RUNS_IN`, a `ReviewRunsIn` for each `ProjectMode`, chosen for the ticket's project by
  `ReviewRunners` behind `ReviewDispatch`. One backend serves a learner's project and a team's, so the place is the
  project's. Studio reviews every project in the chat; Experience reviews a learner's (apprenticeship) on the worker and
  a team's (professional) in the chat:
  - `chat`: a turn in the ticket's own chat, reading the change in that chat's sandbox. On Flow it is
    Review's stage agent (`RunReviewAgent`, briefed by `ReviewerBrief`), with the stage box, rounds and Continue.
    Outside Flow, a job (`review_in_chat`) asks it, through `ReviewInChat`, in the chat working the ticket's pull
    request, else the owner's chat on it, once any other agent's turn there has ended.
  - `worker`: the pass on the codebase worker (`QueueReview`, `run_task_pr_review`), with a checkout or a
    sandbox of its own.
- It reads the change as pushed (`origin/<base>...origin/<head>`), never checking a branch out in the chat's tree.
- In the chat it reviews by the `code-review` skill and ends with `post_review`, which records the round, moves the
  ticket on its verdict and tells the chat, as the worker's review does.
- Review always runs by itself (`FlowSettings.ALWAYS_AUTOMATIC`). On Flow, one review per pull request head
  (`ReviewOnce`, kept by the ticket that took it), and the plan and the linked pull request are checked first
  (`ReviewEntry`).
- Replies to a pull request's thread still run on the worker.

## When something fails

The agent decides: fix what it can (rebase a conflict, rerun a flaky check once, ask the planner again), send the
ticket back a stage with the reason, or give up.

Giving up hands the ticket to its owner: the ticket is marked **Needs you**, the reason is written in its chat, the
owner is told in the app and by email, and Flow moves it no further until a person acts. A stage's agent gives up
after a few rounds of the same failure, so nothing loops.

## The tester

- Runs in the ticket's chat as the QA agent (`TeamDuties.tester_slug`), briefed with the cases and their ids. With
  none, it writes them from the spec first.
- `use_preview` opens the ticket's preview in the renderer's Chromium (`POST /browse`) and takes steps on it (go,
  click, type, press, wait). Each call starts fresh from the home page. Only the preview's own origin is opened. The
  answer is a screenshot, the page's text and the errors it logged; the screenshot is kept in the bucket by id.
- `mark_test_case` passes or fails a case, marked as the agent, with screenshot ids as evidence.
- All cases passed: the ticket moves on once the review and CI pass. A failure: the tester moves it back to Build and
  the teammate gets the failed cases. No preview, or a case it cannot check: it hands the ticket back.
- Three rounds; on the last, a failure is handed back, not sent to Build.

## The releaser

- Runs in the ticket's chat as the DevOps agent (`TeamDuties.releaser_slug`), in place of the owner's merge approval.
- Merges with `merge_pull_request`, by the merge button's rules (review on the latest commit, CI, test cases, GitHub
  able to merge); merging moves the ticket to Done, which tells the project it shipped.
- A branch that needs work (conflicts, behind, CI failed after a push): it says what to fix in the chat and moves the
  ticket back to Build. Branch rules or access only a person has: it hands the ticket back.
- The tester and the releaser share `StageAgentAction`: the run ends when the ticket moves or is handed back, and
  three rounds at most.

## Steps

1. Settings (per-stage switches), the human-owner rule in automatic pulling, and **Needs you**.
2. Plan and Specs: the reviewer agent.
3. Test: the tester (`RunTestAgent`).
4. Deploy: the releaser.
5. Later: a credit cap per project.
