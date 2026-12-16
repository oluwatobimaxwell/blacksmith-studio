/** The note under a price when the money shown and the money taken differ. */
import { describe, expect, it } from 'vitest'
import { chargeNote } from '../currency'

describe('chargeNote', () => {
  it('should call the shown figure approximate when the charge is in the catalog currency', () => {
    expect(chargeNote('NGN', 'USD', 'USD', '$35', 'dollars')).toBe('Approximate — you are charged $35.')
  })

  it('should give the charge in its own currency when it is not the catalog one', () => {
    expect(chargeNote('USD', 'NGN', 'USD', '₦52,500', 'naira')).toBe(
      "Charged in naira — about ₦52,500 at today's rate.",
    )
  })

  it('should say nothing when shown and charged are the same money', () => {
    expect(chargeNote('USD', 'USD', 'USD', '$35', 'dollars')).toBe('')
    expect(chargeNote('NGN', 'NGN', 'USD', '₦52,500', 'naira')).toBe('')
    expect(chargeNote('USD', undefined, 'USD', '', '')).toBe('')
  })
})
