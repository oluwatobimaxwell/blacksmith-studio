import pluralize from 'pluralize'
import type { PlanAdvantage } from './plan-advantage'

/**
 * What the plan carries besides the credits, in the buyer's terms.
 *
 * Only what a plan actually defines: previews, what it takes off
 * credits bought on top, and that it stops when they say so. Features
 * are not on this list because no plan gates one — every plan has
 * every feature, and a line promising otherwise would be found out by
 * the first person who looked.
 */
export function planPerks(advantage: PlanAdvantage): string[] {
  const { livePreviews, currentLivePreviews, topupDiscountPercent } = advantage
  const perks: string[] = []

  if (livePreviews !== null && (currentLivePreviews === null || livePreviews > currentLivePreviews)) {
    const previews = `${livePreviews} live ${pluralize('preview', livePreviews)} at once`
    // "instead of 0" is not a comparison, it is the same fact twice.
    perks.push(currentLivePreviews ? `${previews}, instead of ${currentLivePreviews}` : previews)
  }
  if (topupDiscountPercent > 0) {
    perks.push(`${topupDiscountPercent}% off any extra credits you buy`)
  }
  perks.push('Cancel at any time, from this page')

  return perks
}
