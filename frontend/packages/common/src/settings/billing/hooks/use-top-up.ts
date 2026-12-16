import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CreditConfig } from '@blacksmith/api'
import { DEFAULT_BUNDLE, buildBundles, creditsToCents, personalHorizon } from '../utils/estimate'

interface UseTopUpArgs {
  config: CreditConfig | null
  isOpen: boolean
  /** A month's credit budget — the org's configured per-member cap, or
   *  the seeded default. Sizes the bundles; it is not a limit. */
  monthlyBudget: number
}

/**
 * What is being bought.
 *
 * Earlier versions asked the wrong question in three different ways.
 * First a credit count, with no help arriving at one. Then how many
 * people and for how long, multiplied by a per-member budget the buyer
 * could not see — a quote, not a decision. Then the same with the rate
 * exposed as a field, which made it honest and still left four inputs
 * standing between someone and a top-up they had already decided to
 * make.
 *
 * Three amounts and a default. The buyer picks one and presses the
 * button; anyone who wants a different number opens one field.
 *
 * There is no team here. This is a wallet a person tops up for
 * themselves, and asking how many colleagues will be spending it was
 * modelling a purchasing department that does not exist on this
 * screen.
 */
export function useTopUp({ config, isOpen, monthlyBudget }: UseTopUpArgs) {
  // No fallback floor: the number belongs to whoever takes the money
  // and arrives with the config. Standing one in here reinstates
  // Stripe's $5 the moment that fetch is slow, which is exactly the
  // small naira purchase this screen exists to allow.
  const minCredits = config?.min_credits ?? 0
  const unitMicros = config?.price_per_credit_micros ?? 0

  const bundles = useMemo(() => buildBundles(monthlyBudget, minCredits), [monthlyBudget, minCredits])

  const defaultCredits = bundles[DEFAULT_BUNDLE]?.credits ?? minCredits

  // Which of the three is chosen, or `null` once the buyer opens the
  // custom field. Not a fourth bundle: a typed amount and a chosen one
  // would otherwise fight over the same number.
  const [bundle, setBundle] = useState<number | null>(DEFAULT_BUNDLE)
  const [typedCredits, setTypedCredits] = useState(defaultCredits)

  // Reopening starts over. A half-made decision carried across from a
  // session the buyer abandoned is worse than a blank one — they have
  // no idea what state they are looking at.
  useEffect(() => {
    if (!isOpen) return
    setBundle(DEFAULT_BUNDLE)
    setTypedCredits(defaultCredits)
  }, [isOpen, defaultCredits])

  const chosen = bundle === null ? null : bundles[bundle]
  const credits = chosen ? chosen.credits : typedCredits

  // Opening the custom field seeds it from whatever bundle was showing,
  // so the first thing the buyer sees is the number they were already
  // looking at rather than a reset.
  const customise = useCallback(() => {
    if (chosen) setTypedCredits(chosen.credits)
    setBundle(null)
  }, [chosen])

  const setCredits = useCallback((next: number) => {
    setBundle(null)
    setTypedCredits(Math.max(0, Math.round(next)))
  }, [])

  // The charge, computed from the credits exactly as the server
  // computes it — so the figure on the button is the figure billed.
  const totalCents = useMemo(() => (credits > 0 ? creditsToCents(credits, unitMicros) : 0), [credits, unitMicros])

  return {
    bundles,
    bundle,
    setBundle,
    customise,
    isCustom: bundle === null,
    credits,
    setCredits,
    totalCents,
    minCredits,
    unitMicros,
    /** Part of the contract the shared summary reads, alongside
     *  `credits` and `totalCents` — each tab says what its own amount
     *  buys, in the terms it was chosen in. */
    horizon: personalHorizon(credits, monthlyBudget),
    /** The provider will not take a charge under its minimum, so this
     *  is the one bound left. */
    inRange: credits >= minCredits,
  }
}
