import { parseApiError, parseQuotaError, type QuotaAction, type QuotaResolution } from '@blacksmith/api'
import type { MessageFailureAction } from '@blacksmith/ui-kit'

export interface SendFailure {
  reason: string
  /** Only set when the server named something better than retrying and
   *  this reader is the one who can do it. */
  action?: MessageFailureAction
  /** The workspace's standing said no (a trial that ended, a payment
   *  overdue). Not a fault, and retrying meets the same answer. */
  isPlanRefusal?: boolean
}

/** A refusal that isn't a quota, and where it leads: the plans, or the
 *  billing page for a payment to fix. */
const PLAN_REFUSAL_ACTIONS: Record<string, { label: string; to: QuotaAction }> = {
  plan_needed: { label: 'Choose a plan', to: 'upgrade_plan' },
  trial_ended: { label: 'See plans', to: 'upgrade_plan' },
  past_due: { label: 'Update payment', to: 'top_up' },
}

/** Where each resolution leads. The server names the action; the
 *  client owns routing, so a new destination is a change here and
 *  nowhere else. */
const ACTION_LABELS: Partial<Record<QuotaAction, string>> = {
  edit_budget: 'Edit budget',
  top_up: 'Add credits',
  upgrade_plan: 'See plans',
}

/**
 * Turn a failed send into what the reader should see: what happened,
 * and — when there is one — the way out.
 *
 * A refused send is not a network hiccup, and "Retry" is the wrong
 * only-offer for it: retrying a request the server declined on purpose
 * fails the same way until the underlying limit moves. So when the
 * server says which lever moves it *and* that this reader may pull it,
 * that becomes a link. When they may not, the copy names who to ask
 * instead of dangling a control that would 403.
 */
export function describeSendFailure(error: unknown, hrefs: Partial<Record<QuotaAction, string>>): SendFailure {
  const raw = (error as { cause?: unknown })?.cause ?? error
  const quota = parseQuotaError(raw)
  if (quota) return describeQuotaFailure(quota, hrefs)

  const parsed = parseApiError(raw)
  const refusal = parsed.code ? PLAN_REFUSAL_ACTIONS[parsed.code] : undefined
  const reason = parsed.message || (error as Error | undefined)?.message || ''
  if (!refusal) {
    return { reason: (error as Error | undefined)?.message || reason }
  }
  const href = hrefs[refusal.to]
  return {
    reason,
    isPlanRefusal: true,
    ...(href ? { action: { label: refusal.label, href } } : {}),
  }
}

/**
 * The same account for a refusal that did not arrive as an error — a
 * background run billing stopped, say — so every surface offers the
 * same way out in the same words.
 */
export function describeQuotaFailure(
  quota: { detail: string; resolution: QuotaResolution },
  hrefs: Partial<Record<QuotaAction, string>>,
): SendFailure {
  const { action, allowed, reason } = quota.resolution
  if (!allowed) {
    // No control — just the sentence, plus who can act on it.
    return { reason: [quota.detail, reason].filter(Boolean).join(' ') }
  }

  const label = ACTION_LABELS[action]
  const href = hrefs[action]
  if (!label || !href) return { reason: quota.detail }

  return { reason: quota.detail, action: { label, href } }
}
