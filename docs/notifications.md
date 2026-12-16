# Notifications

What tells a person that something needs them, or that something they care about happened, when they are not looking at it. Planned, not built: this lists the notifications Blacksmith Experience has, the ones the recent work needs, and the rules they all follow.

## How a notification reaches someone

- **Inbox.** Every notification is a receipt in the notifications list (the project's panel, or the drawer outside a project), opening what it is about in one click.
- **Bell.** Only the kinds in `ATTENTION_EVENT_KINDS` put a number on the bell: something waits on the reader. Everything else sits in the inbox unbadged.
- **Email.** Sent for what cannot wait or is a record (security, billing, account). Everything else reaches email through the morning digest only.
- **Muting.** Each kind belongs to a category. Toggleable categories can be muted in settings; account, billing, academy and jobs always send.

Sent with `NotificationService.notify` (one person) or `notify_project_members`; kinds are `NotificationEvent` (`apps/notifications/enums/events.py`), and the frontend draws each by `notificationKind` (`packages/common/src/notifications/utils/notification-kind.ts`).

## What exists

Sprints and planning, meetings, channels and DMs, the ticket thread (`task_comment_posted`), assignment (`task_assigned`), code review verdicts (`pr_review_completed`, `pr_review_no_changes`), docs, digests, growth, setup, account and sign-in, billing (including `low_balance_warning`), academy, challenges and jobs.

None of it covers a teammate at work, the pull request after review, Infrastructures or Security.

## What is needed

**Who** is the person the work is for: a ticket's owner, or the person whose chat it is. **Managers** are whoever manages the project. **Bell** says whether it badges. **Email** is now, digest or no.

### Teammates at work (category: Teammates, new)

| Kind | When | Who | Bell | Email | Opens |
| --- | --- | --- | --- | --- | --- |
| `teammate_asked_question` | A teammate asks a question (`ask`) and waits for the answer | Who | Yes | Now, if unanswered after 10 minutes | The chat, on the question |
| `teammate_finished` | A turn ends with changes pushed, or with nothing to change | Who | No | Digest | The chat |
| `teammate_failed` | A turn fails, or a run dies (`dead_runs`) | Who | Yes | No | The chat |
| `teammate_out_of_credits` | A turn is refused or stopped for credits (`credit_refusal`) | Who, and the workspace's owner | Yes | Now | Billing |
| `teammate_needs_github` | The person's GitHub access ended and could not be renewed | Who | Yes | Now | Integrations |
| `connector_needs_reconnect` | A connector's sign-in expired while a teammate used it | Who | Yes | Digest | Connectors |

### The pull request (category: Sprints)

| Kind | When | Who | Bell | Email | Opens |
| --- | --- | --- | --- | --- | --- |
| `ci_checks_failed` | A check fails on a ticket's or chat's pull request, once per commit | Who | Yes | No | The ticket's CI checks |
| `pull_request_ready_to_merge` | Every check passed, the review approved the current commit and GitHub can merge | Who | Yes | Digest | The ticket's Merge step |
| `pull_request_conflicts` | The pull request has conflicts with its base | Who | Yes | No | The ticket, Fix conflicts |
| `pull_request_merged` | Merged here or on GitHub, which closes the ticket | Who, and managers | No | Digest | The ticket |
| `review_started_again` | New commits after an approval started another review | Who | No | No | The ticket's review |
| `design_review_requested` | The work reaches design review | The project's design reviewers | Yes | Digest | The design page |
| `qa_ready` | Test cases are written and the change waits to be tested | The project's QA | Yes | Digest | The test cases |

### Infrastructures (category: Infrastructure, new)

| Kind | When | Who | Bell | Email | Opens |
| --- | --- | --- | --- | --- | --- |
| `deploy_failed` | A deployment fails (`deployment_progress`) | Who started it, and managers | Yes | Now for production, else no | The deployment |
| `deploy_succeeded` | A production deployment succeeds | Who started it | No | No | The deployment |
| `environment_down` | An environment's runtime goes down or degraded (`environment_runtime`) | Managers | Yes | Now | The environment |
| `environment_recovered` | It runs again | Managers | No | No | The environment |
| `server_offline` | A linked server stops reporting (`machine_presence`) | Managers | Yes | Now | Servers |
| `server_online` | It reports again | Managers | No | No | Servers |
| `server_command_requested` | A teammate asks to run a command on a server and waits (`ServerCommandState.WAITING`) | Who, if they may manage the environment, else managers | Yes | Now, if still waiting after 10 minutes | The chat, on the request |
| `preview_ready` | A ticket's or branch's preview is up | Who | No | No | The preview |

### Security (category: Security, new)

| Kind | When | Who | Bell | Email | Opens |
| --- | --- | --- | --- | --- | --- |
| `security_findings_new` | A scan finds critical or high findings it had not seen before | Managers | Yes | Now when critical, else digest | The Security center, filtered to the new ones |
| `security_scan_finished` | A scan someone started finishes | Who started it | No | No | The Security center |
| `security_scan_failed` | A scan fails | Managers | No | Digest | The Security center |
| `security_secret_exposed` | A finding is a secret in the code | Managers | Yes | Now, whatever the mute | The finding |

A fix ticket Aleks opens from a finding already notifies its assignee through `task_assigned`.

### Workspace (category: Account)

| Kind | When | Who | Bell | Email | Opens |
| --- | --- | --- | --- | --- | --- |
| `workspace_member_joined` | Someone accepts an invitation to the workspace | The workspace's owner | No | Digest | Members |
| `seats_almost_full` | One seat is left | The workspace's owner | Yes | Now | Seats |

## Rules every new notification follows

- **One per thing.** A notification is keyed by what it is about (the run, the commit, the deployment, the finding); the same thing never notifies twice. A second failure on the same commit, or a server flapping, updates the receipt rather than adding one.
- **Not while they are looking.** When the person has the page open (the chat, the deployment), the page shows it and no receipt is written. Questions and server-command requests still notify if unanswered after 10 minutes.
- **Good news is quiet.** Finished, recovered and merged never badge.
- **Who can act.** Sent only to people who may do what it asks: a server-command request to someone who may manage the environment, a merge prompt to whoever may merge.
- **Plain words.** Titles say what happened and what to do: "Maya is waiting for your answer on S1-001", "Production deploy failed", "3 new critical findings". No em dashes, no jargon.

## Building it

- New kinds go in `NotificationEvent`, with their categories (`Teammates`, `Infrastructure`, `Security`, toggleable; `security_secret_exposed` bypasses the mute), the bell's kinds added to `ATTENTION_EVENT_KINDS`, and each drawn in `notificationKind` (a bot for teammates, a server for Infrastructures, a shield for Security).
- Each is sent from the one place its event already happens: `ConversationTools.ask`, `task_run_service` and `dead_runs`, `credit_refusal`, `PullRequestChecks.refresh` on a change of state, `MergedTicket`, `ReviewFreshness`, `deployment_progress`, `environment_runtime`, `machine_presence`, `server_commands`, `security_scans`.
- "Not while they are looking" needs presence: the realtime connection already knows who is on a project's channel; it needs to know the page.
- Order: teammates and the pull request first (the studio is where work waits on people), then Infrastructures, then Security.
