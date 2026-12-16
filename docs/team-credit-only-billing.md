# Team workspaces: credit-only billing

Status: built 2026-11-26, not committed.

## Decision

This changes the team workspace and the team app only. Team workspaces pay only with credits. They have no plan, no trial and no subscription. AI work is allowed while the workspace's wallet covers it, within its budgets. Nothing else is gated by billing: no seats, no "choose a plan" block, no expired or past-due block, no plan cap on previews.

- Personal, school and hiring workspaces keep plan billing as it is.
- The team app only makes team workspaces (`MAIN_APP_HANDOFF` sends personal, school and hiring to the main app). So "the team app is credit-only" and "team workspaces are credit-only" are the same rule. The backend decides it from the workspace's kind, so it holds whichever app or agent acts on the workspace.
- A new team workspace starts with **0 credits**. There is no welcome grant.
- There are no paying team customers, so there is **no migration**. Existing team subscription rows stay and are ignored.
- **Out of scope for now: pricing for the team app and the studio site.** The team plans and their prices stay in the catalogue untouched; a team simply cannot buy them. No website or studio site pricing changes.

## The rule: billing mode per workspace

One owner, in `apps/billing/mode.py`:

- `CREDIT_KINDS = (OrganizationKind.TEAM,)`.
- `billing_mode_for(organization)`: `credit` for a credit kind, else the deployment's `BILLING_MODE`.
- `is_credit_mode_for(organization)` and `plan_limits_enforced_for(organization)` replace the deployment-wide `is_credit_mode()` and `plan_limits_enforced()` wherever a workspace is known.
- The deployment-wide helpers stay only where no workspace exists, such as the startup check in `billing/checks.py`.

The deployment-wide credit mode already does everything a team needs: no monthly bundle, no caps, no write block, wallet-only charging, and top-up as the only lever. The work is mostly pointing each check at the workspace.

## Everything that touches it

### Backend: the gates (switch to the per-workspace rule)

| Place | What it gates today | Change |
| --- | --- | --- |
| `billing/services/subscriptions/workspace_standing.py`: `refusal`, `refusal_code`, `require` | the `plan_needed`, `trial_ended` and `past_due` block | `plan_limits_enforced_for(subject.organization)`: never refuses a team |
| `billing/services/quota/quota_service.py`: `require_under` | plan caps with a count (seats, live previews) | per workspace: no cap for a team |
| same file: `spend_ai_credits`, `check_ai_credits_available`, through `billing/services/credits/sources/` | bundle first, then wallet | per workspace: wallet only for a team. Budgets still apply. |
| `billing/services/credits/credit_balance.py` | the balance shown (bundle + wallet) | per workspace: wallet only for a team |
| `billing/quota_resolution.py`: `describe_refusal`, `quota_action` | 402 wording, and "upgrade plan" vs "top up" | per workspace: a team is told about credits and offered a top-up |
| `utils/capabilities/plan/base.py` (`PlanCapability._standing`) and `utils/capabilities/plan/_helpers.py` | the `plan.*` capabilities, e.g. `plan.can_create` | per workspace: a team is always in good standing |
| `billing/services/seats/seat_gate.py`: `require_room_to_invite`, `require_room_to_join`, `require_room_to_renew`, `require_plan` | team invites, a member's first project, invites resent | a team has no seats: its developer count and `require_room_to_join` are deleted, with the join check in `projects/services/project_membership_service.py`. Invites and resends need only a plan, which a team's standing never refuses. |
| `previews/services/environments/preview_plan.py` (`PreviewPlan.for_project`) | whether a project may have a preview, its size, and the live-preview cap | no plan gate for a credit kind: allowed, the host's default size, no cap. A team's previews run on the servers it links, so billing has nothing to limit or charge. |

### Backend: subscriptions and selling (refuse or skip for a team)

| Place | Change |
| --- | --- |
| `billing/serializers/subscription.py` `billing_mode` | `billing_mode_for(obj.organization)`, so a team's payload reads `credit` and its `write_block` reads blank |
| `billing/plans/plan_catalog.py` `require_offered_to` | refuse a credit kind any plan (`is_credit_kind` in `mode.py`). This covers checkout, plan change and putting a team on a plan by hand. |
| `billing/services/seats/seat_sale.py` | refuse credit kinds once, in `SeatSale.open_to`, which every sale goes through |
| `billing/defaults.py` (`SEAT_METRICS[TEAM]`) | remove the team entry; it is unused once seats skip teams |

### Backend: lifecycle (skip a team)

| Place | Change |
| --- | --- |
| `organizations/services/organization_service.py` and `billing/services/subscriptions/subscription_provisioner.py` (`ensure_subscription_shell`, `StartingPlan`) | a new team gets its subscription shell as `NO_PLAN` and **active**, not expired, so nothing reads it as lapsed. The wallet and budgets hang off it. |
| `subscription_provisioner._add_welcome_credits` | skips credit kinds, so a team starts with 0 credits in either mode; the other kinds keep the grant in a credit-mode deployment |
| `billing/services/subscriptions/trial_expiry.py`, the trial-ending sweep in `billing/tasks.py` | read `Subscription.objects.plan_billed()`, which leaves credit kinds out |
| `billing/tasks.py`: failed payment and cancellation emails | skip a workspace in credit mode |
| `billing/services/subscriptions/subscription_sync_service.py`, `services/webhooks/` | no change. With no team subscriptions sold, nothing arrives for them. |
| Low-balance alert sweep, budgets (`CreditBudgetService`) | no change: they are how a credit team is warned and capped |

### Team app (frontend)

Most screens already follow the server and clear by themselves once `billing_mode` reads `credit` and `write_block` reads blank:
- invite gates in `use-org-members-surface` and `add-member-control`;
- plan-needed dialogs and cards (`billing/plan-needed/*`);
- preview plan-needed (`previews/preview-plan-needed`);
- billing banners;
- 402 wording (`utils/plan-refusal.ts`, `utils/send-failure.ts`);
- the menu's "Credits" label (`visibleOrgSections`).

Changes needed:

| Place | Change |
| --- | --- |
| `router/created-workspace-path.ts` | a new workspace opens on its overview, never the plans page. The team app makes only team workspaces, and they are credit-only. |
| `pages/org/routes.tsx`, `router/paths.ts` (`OrgBillingPlans`), and the plans picker with its `RequirePlanMode` | remove the `/:workspaceId/billing/plans` route and path |
| `shared/hooks/use-quota-failure-hrefs.ts` | no `upgrade_plan` link: the server only offers a team a top-up |
| `pages/org/sections/billing-section/` | `BillingSection` always draws `CreditsPage`. `SubscriptionPage`, `PlanCard`, `usePlanReading` and the plan half of `useBillingData` are deleted. `plansPath` is optional in the shared config and the team gives none, so nothing offers a plan. |
| `pages/org/sections/overview-section/hooks/use-team-spend.ts`, `pages/org/utils/visible-org-sections.ts` | no change: both read the mode from the server, which says `credit` for a team, so the alerts and the "Credits" label already follow. |
| `pages/manager-invite/manager-invite.tsx` | "take a manager seat" is about managers, not billing seats. Reword to "join as a manager". |

The shared billing code in `@blacksmith/common` stays as it is: the user app still sells plans.

## Tests

- `mode.py`: a team is credit whatever `BILLING_MODE` says, and the other kinds follow the setting.
- `QuotaService`: a team with no plan has no write block, runs AI on its wallet only, is refused at 0 credits with a top-up offer, and is held by its budgets. A school with no plan is still refused.
- `SeatUsage`: a team can invite any number of people and put them on projects. A school is still capped.
- `PlanCapability`: `plan.can_create` allows a team with no plan.
- Selling: a team plan, extra seats and putting a team on a plan by hand are refused.
- Previews: a team project with no plan can have a preview, with no plan cap.
- Team app:
  - a new team workspace opens on the overview;
  - billing settings show Credits;
  - the plans route is gone;
  - an out-of-credits link opens Credits.
