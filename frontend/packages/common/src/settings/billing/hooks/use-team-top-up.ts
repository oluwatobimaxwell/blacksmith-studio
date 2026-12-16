import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CreditConfig } from '@blacksmith/api'
import {
  DEFAULT_TEAM_MONTHS,
  DEFAULT_TEAM_RATE,
  DEFAULT_TEAM_SIZE,
  creditsToCents,
  teamHorizon,
} from '../utils/estimate'

interface UseTeamTopUpArgs {
  config: CreditConfig | null
  isOpen: boolean
}

/** Nothing in the three terms may be zero: the product would be, and
 *  a purchase of nothing is not a state worth modelling. */
const atLeastOne = (n: number) => (Number.isFinite(n) ? Math.max(1, Math.round(n)) : 1)

/**
 * A top-up sized for a team: how many people, for how long.
 *
 * Deliberately its own hook rather than a mode inside `useTopUp`. The
 * two tabs answer different questions — one buys an amount, the other
 * provisions a headcount — and folding them together is how the
 * earlier versions of this screen ended up asking a solo buyer how
 * many colleagues would be spending their credits. Keeping them apart
 * means the personal path cannot regress when this one changes.
 *
 * Both hooks expose `credits`, `totalCents` and `inRange`, which is
 * the whole contract the shared checkout button and summary need. The
 * flow picks one; neither knows the other exists.
 */
export function useTeamTopUp({ config, isOpen }: UseTeamTopUpArgs) {
  // No fallback floor: the number belongs to whoever takes the money
  // and arrives with the config. Standing one in here reinstates
  // Stripe's $5 the moment that fetch is slow, which is exactly the
  // small naira purchase this screen exists to allow.
  const minCredits = config?.min_credits ?? 0
  const unitMicros = config?.price_per_credit_micros ?? 0

  const [people, setPeopleState] = useState<number>(DEFAULT_TEAM_SIZE)
  const [months, setMonthsState] = useState<number>(DEFAULT_TEAM_MONTHS)
  // The rate is a field, not the org's cap. See `DEFAULT_TEAM_RATE`.
  const [rate, setRateState] = useState<number>(DEFAULT_TEAM_RATE)
  // Whether that field is on screen. Third of three questions, and the
  // only one whose unit the buyer has never seen — a roster and a
  // runway are things they know, a per-person credit rate is a figure
  // they have to accept or argue with. So the estimate is stated in the
  // sentence and the field opens on request, as the personal tab's
  // custom amount does.
  const [isRateOpen, setRateOpen] = useState(false)

  // Reopening starts over, matching the personal tab.
  useEffect(() => {
    if (!isOpen) return
    setPeopleState(DEFAULT_TEAM_SIZE)
    setMonthsState(DEFAULT_TEAM_MONTHS)
    setRateState(DEFAULT_TEAM_RATE)
    setRateOpen(false)
  }, [isOpen])

  // Chips and the free inputs write through the same setters, so
  // there is one value per term however it was set — no mode to track
  // and no way for a chip and a field to disagree.
  const setPeople = useCallback((n: number) => setPeopleState(atLeastOne(n)), [])
  const setMonths = useCallback((n: number) => setMonthsState(atLeastOne(n)), [])
  const setRate = useCallback((n: number) => setRateState(atLeastOne(n)), [])
  const editRate = useCallback(() => setRateOpen(true), [])

  const credits = people * months * rate

  const totalCents = useMemo(() => creditsToCents(credits, unitMicros), [credits, unitMicros])

  return {
    people,
    months,
    rate,
    setPeople,
    setMonths,
    setRate,
    editRate,
    isRateOpen,
    credits,
    totalCents,
    minCredits,
    horizon: teamHorizon(people, months),
    /** The provider will not take a charge under its minimum. This
     *  used to be unreachable: the product was floored to `minCredits`
     *  first, so a rate of 1 silently became a 1,000-credit purchase
     *  and the disabled state never fired. Refusing is the honest
     *  answer — rounding somebody's stated amount up by a thousandfold
     *  is not a rounding. */
    inRange: credits >= minCredits,
  }
}
