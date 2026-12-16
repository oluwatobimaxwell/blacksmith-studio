import { describe, expect, it } from 'vitest'
import type { PlanAdvantage } from '../plan-advantage'
import { planPerks } from '../plan-perks'

function advantage(over: Partial<PlanAdvantage> = {}): PlanAdvantage {
  return {
    name: 'Plus',
    priceCents: 1_400,
    monthlyCredits: 3_600,
    extraCredits: 1_100,
    livePreviews: 2,
    currentLivePreviews: 1,
    topupDiscountPercent: 5,
    ...over,
  }
}

describe('planPerks', () => {
  it('should say what the plan adds over the one in hand', () => {
    expect(planPerks(advantage())).toEqual([
      '2 live previews at once, instead of 1',
      '5% off any extra credits you buy',
      'Cancel at any time, from this page',
    ])
  })

  it('should count one preview in the singular', () => {
    const perks = planPerks(advantage({ livePreviews: 1, currentLivePreviews: null }))

    expect(perks[0]).toBe('1 live preview at once')
  })

  it('should not compare against none, which says the same thing twice', () => {
    const perks = planPerks(advantage({ livePreviews: 1, currentLivePreviews: 0 }))

    expect(perks[0]).toBe('1 live preview at once')
  })

  it('should leave out previews the plan does not add', () => {
    const perks = planPerks(advantage({ livePreviews: 2, currentLivePreviews: 2 }))

    expect(perks).not.toContain('2 live previews at once, instead of 2')
  })

  it('should leave out a discount the plan does not give', () => {
    const perks = planPerks(advantage({ topupDiscountPercent: 0 }))

    expect(perks.some((perk) => perk.includes('off any extra credits'))).toBe(false)
  })

  it('should always say the plan can be stopped', () => {
    const bare = planPerks(advantage({ livePreviews: null, topupDiscountPercent: 0 }))

    expect(bare).toEqual(['Cancel at any time, from this page'])
  })
})
