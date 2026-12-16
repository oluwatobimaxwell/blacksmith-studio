import pluralize from 'pluralize'
import type { CreditBudget } from '@blacksmith/api'

/** Suggested per-member monthly budget when the org hasn't configured
 * one — mirrors the seeded `all_members·month` default. */
export const DEFAULT_PER_MEMBER_BUDGET = 5_000

/** Team sizes offered on the team tab. Past twenty the chips stop
 *  being the right tool and the personal tab's custom field is. */
export const TEAM_SIZE_OPTIONS = [2, 3, 5, 10, 20] as const

/** Runways offered on the team tab, in months. */
export const RUNWAY_OPTIONS = [1, 3, 6, 12] as const

/** Credits one person may spend a month, where the team tab starts.
 *
 *  A flat default rather than the org's configured cap: a budget is a
 *  ceiling somebody set for governance, and using it as the rate here
 *  quietly bought the most the team could possibly spend. This is a
 *  working figure, and it is a field, so anyone who knows better
 *  changes it. */
export const DEFAULT_TEAM_RATE = 3_500

/** Where the team tab opens: the smallest team over the shortest
 *  runway, for the same reason the personal tab opens on its smallest
 *  bundle — a default should ask for the least. */
export const DEFAULT_TEAM_SIZE = 2
export const DEFAULT_TEAM_MONTHS = 1

/** The org's configured per-member monthly cap, or the suggested
 *  default when none is set.
 *
 *  It used to return `{ value, configured }` so a caller could label
 *  which one it came from. Nothing labels it any more — the personal
 *  tab is a wallet, not a governance surface — so the flag was a
 *  second field every caller destructured past. */
export function perMemberMonthlyBudget(budgets: CreditBudget[] | undefined): number {
  const match = budgets?.find((b) => b.scope === 'all_members' && b.period_kind === 'month')
  return match ? match.limit : DEFAULT_PER_MEMBER_BUDGET
}

/** Credits → USD cents at the given unit price (micro-dollars per
 *  credit), rounded UP so the preview matches what checkout charges. */
export function creditsToCents(credits: number, unitMicros: number): number {
  return Math.max(1, Math.ceil((credits * unitMicros) / 10_000))
}

/**
 * How long a purchase lasts, in the terms the buyer sized it in.
 *
 * One sentence per tab, because there is no sentence that is true of
 * both. The summary used to divide every amount by a single person's
 * monthly budget, so a team buying three months for five people was
 * told beside it that this was "about eleven months of usage" — two
 * answers to the same question, both ours, and the one the buyer had
 * just typed was not the one we repeated back.
 */
export function personalHorizon(credits: number, monthlyBudget: number): string {
  // Whole months: a decimal implies a precision a month of real usage
  // does not have.
  const months = monthlyBudget > 0 ? Math.round(credits / monthlyBudget) : 0
  return months >= 1
    ? `About ${months} ${pluralize('month', months)} of usage at your usual budget.`
    : 'A little under a month of usage at your usual budget.'
}

/** The team tab already asked for the runway; this repeats it back
 *  rather than deriving a second one. */
export function teamHorizon(people: number, months: number): string {
  return `Covers ${people} ${pluralize('person', people)} for ${months} ${pluralize('month', months)} at this rate.`
}

export interface CreditBundle {
  credits: number
  /** How a month at this amount is likely to feel. Guidance, not a
   *  promise — see `buildBundles`. */
  guidance: string
}

/** Fractions of a month's budget, and roughly what each buys.
 *
 *  Starting at a fifth of a month rather than half: the first number
 *  someone reads sets the scale for the other two, and opening on a
 *  figure that feels like a commitment makes the whole row feel like
 *  one. At the seeded budget these are 1,000 / 2,500 / 5,000 — the
 *  smallest being exactly the least we are allowed to sell. */
const BUNDLE_STEPS = [
  { of: 0.2, guidance: 'About a week' },
  { of: 0.5, guidance: 'About two weeks' },
  { of: 1, guidance: 'About a month' },
] as const

/** The index that opens selected — the smallest.
 *
 *  A default is an anchor whatever it is, and the middle one anchors
 *  higher, which is the version of this that sells more. It also
 *  presumes: it puts a number in the buyer's basket that they did not
 *  ask for and have to notice in order to reduce. The smallest asks
 *  for the least and leaves the other two a click away, which is the
 *  trade worth making on a wallet someone tops up repeatedly — the
 *  second purchase is easy, and it is only easy if the first one felt
 *  fair. */
export const DEFAULT_BUNDLE = 0

/** Keeps a derived amount readable — 2,500 rather than 2,487. */
const BUNDLE_STEP = 500

/**
 * Three amounts to choose between, sized from a month's budget.
 *
 * The flow used to ask four questions — team size, runway, rate, total
 * — to arrive at a number. Every one is answerable, but someone
 * topping up their own wallet is not configuring a purchase, and four
 * inputs is four chances to stop.
 *
 * **The durations are guidance, not a guarantee.** Nobody spends their
 * budget evenly, and a bundle sold as "one month" is a promise the
 * usage will break. So the amounts are fractions of a month and
 * *described* loosely — a week, a fortnight, a month — which is the
 * shape of the judgement the buyer is actually making. Credits roll
 * over, so guessing high costs nothing, and the surface says so.
 */
export function buildBundles(monthlyBudget: number, minCredits: number): CreditBundle[] {
  let previous = 0

  return BUNDLE_STEPS.map(({ of, guidance }) => {
    const rounded = Math.max(1, Math.round((monthlyBudget * of) / BUNDLE_STEP)) * BUNDLE_STEP

    // Two floors, in order. Nothing below what the provider will
    // charge for, and nothing equal to the option before it — a small
    // enough budget collapses the fractions onto the same number, and
    // three identical amounts is a picker with one option and two
    // decoys.
    const credits = Math.max(rounded, minCredits, previous + BUNDLE_STEP)
    previous = credits

    return { guidance, credits }
  })
}
