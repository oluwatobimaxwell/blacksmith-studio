# Run capacity: waiting, and raising the limit

**Status:** waiting is built; no plan or purchase is tied to it yet · **Substrate:**
`backend/services/launcher/`, `apps/ai/tasks/implement_task.py`,
`apps/sprints/services/task_work/run_waker.py`, the studio's waiting card

A teammate's run needs a machine of its own. When none is free, the run waits
and the studio says so. That waiting moment is where a workspace would be told
it can raise its limit, by subscribing to more or buying it. This doc records
how waiting works today and what has to be true before we offer that.

---

## How waiting works today

- **The limit is the platform's, not the workspace's.** The launcher counts
  every running container on the node and refuses a new one past its cap
  (`at_capacity`). Every customer shares that cap.
- **A refused run is queued, not failed.** It shows "Waiting to start" in the
  studio, "Up next" in the working drawer, and "queued" in the project banner.
- **A freed machine wakes the longest-waiting run.** Discarding a container
  sends `sandbox_released`; `RunWaker` starts the oldest queued run after 10s.
- **Fallback:** a retry every 20 minutes, 5 times. After an hour and forty minutes the run fails
  with "No machine came free to run this."
- **Reviews wait separately,** on the project's checkout rather than a machine,
  every 90 seconds.

## What we could gate behind a plan

Credits already meter what a run costs. These gate how much, how fast and how
far, which credits do not.

| Lever | Today | What a plan would change |
|---|---|---|
| **Parallel runs** (sandbox capacity) | One cap for the whole platform, set by the node's memory; each sandbox is 2 CPUs and 4 GB | How many of a workspace's runs may hold a machine at once |
| **Teammate instances** | No limit of its own: one teammate can work several tickets, bounded only by machines | How many tickets one teammate works at the same time |
| **Machine size** | Every sandbox is 2 CPUs and 4 GB | Bigger machines, so builds and test suites finish sooner |
| **Run length** | A run is stopped after 40 minutes | Longer runs for large changes |
| **Warm sandbox** | A ticket's container is kept 15 minutes after its last run | Kept longer, so a follow-up or a send-back starts without a fresh clone |
| **Fix rounds** | Up to 3 rounds of review and fixes before the ticket comes back to the owner | More rounds before a person has to step in |
| **Queue priority** | First come, first served | A workspace on a higher plan goes ahead in the queue |
| **Activity history** | A run's step-by-step trail is kept 4 hours | Kept for the life of the ticket |

Parallel runs and teammate instances are the two that make a run wait, so they
are the ones the waiting card can offer. Each lever is a separate allowance, so
a plan can combine them freely.

Two ways to get more, to be decided with pricing:

- **Plan:** each plan carries its allowances.
- **Add-on:** a purchasable bump, like credit top-ups.

## When we may offer it

Only when **the workspace's own allowance** is what made the run wait. When the
platform is full, raising the workspace's limit changes nothing, and offering
it would be selling something that does not help. The waiting card must be able
to tell the two apart before it shows an offer.

| Why it is waiting | What the card says | Offer |
|---|---|---|
| Workspace at its parallel-run allowance | "Your workspace runs N at a time. This starts when one finishes." | Yes |
| Teammate at their instance allowance | "Maya works N tickets at a time. This starts when one of them is done." | Yes |
| Platform full | "The machines are busy. This starts as soon as one is free." | No |
| Same teammate busy, but no allowance reached | "Maya is finishing TFNFIO-002 first." | No |

## How the offer behaves

The same way the out-of-credit offer does (`describeQuotaFailure`,
`useBillingBlock`), so every billing limit reads the same:

- Someone who can manage billing sees the action: **Add capacity** or **See plans**.
- Everyone else sees who to ask: "Ask an owner, admin, or billing manager to raise it."
- The server names the action, the client owns where it leads. Add a new
  resolution action (e.g. `add_capacity`) rather than reusing `top_up`.

## Where it shows

- **Studio waiting card:** the main place. The run is waiting right there.
- **Working drawer, "Up next":** one line under the queued rows, not on each row.
- **Project banner, when everything is queued:** the "View queue" strip.

## Open questions

- Are allowances per workspace or per project?
- Do reviews count against parallel runs, or only runs that write?
- Does a longer run length or bigger machine cost more credits per minute, or
  only unlock the option?
- Does a waiting run hold its place in line, or give way to a workspace that
  paid for more?
- What is the free allowance?
