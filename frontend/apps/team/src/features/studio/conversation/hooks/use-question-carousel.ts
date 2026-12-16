import { useState } from 'react'

/** Which of a card's questions shows, one at a time, and moving through them. */
export function useQuestionCarousel(count: number) {
  const [index, setIndex] = useState(0)
  const go = (next: number) => setIndex(Math.min(Math.max(next, 0), count - 1))
  return { index, count, isLast: index >= count - 1, go, next: () => go(index + 1) }
}

export type QuestionCarousel = ReturnType<typeof useQuestionCarousel>
