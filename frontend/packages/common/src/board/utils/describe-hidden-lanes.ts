import { formatList } from '../../utils/format-list'

/**
 * Names the board columns currently out of view.
 *
 * "Blocked and Done are further right" is the affordance that
 * actually helps someone who has never met a horizontally scrolling
 * board: an arrow says a direction, this says what is over there, and
 * doubles as a list of what the board even has.
 */
export function describeHiddenLanes(labels: string[], canScrollLeft: boolean, canScrollRight: boolean): string {
  if (canScrollRight && !canScrollLeft) {
    return `${andList(labels.slice(-2))} further right`
  }
  if (canScrollLeft && !canScrollRight) {
    return `${andList(labels.slice(0, 2))} back to the left`
  }
  return 'More columns either side'
}

/** "A is" / "A and B are" / "A, B and C are" — the verb agrees with
 *  the count, which is the one bit of grammar worth a test. */
function andList(labels: string[]): string {
  if (labels.length === 0) return 'More columns'
  if (labels.length === 1) return `${labels[0]} is`
  return `${formatList(labels)} are`
}
