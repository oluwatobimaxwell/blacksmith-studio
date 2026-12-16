import { THE_REVIEWER } from '@/shared/utils'

/** How a review on the pull request is said: as a line in the details, or as a card in the chat, which says the review
 *  runs in a session of its own, beside the chat's. */
export function reviewingCopy(
  { prNumber, isReading, doing }: { prNumber: number; isReading: boolean; doing: string },
  isCard: boolean,
): { title: string; detail: string } {
  const { name } = THE_REVIEWER
  if (!isCard) return { title: isReading ? `${name} is reviewing` : `${name} reviews this next`, detail: doing }
  return {
    title: isReading
      ? `${name} is reviewing pull request #${prNumber}`
      : `${name} reviews pull request #${prNumber} next`,
    detail: `In a session of its own · ${doing}`,
  }
}
