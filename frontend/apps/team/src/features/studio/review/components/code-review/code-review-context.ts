import { createContext, useContext } from 'react'
import type { CodeReview } from '../../hooks/use-code-review'

/** The review comments on the change, for every page of the studio that reads its lines; null outside a studio. */
export const CodeReviewContext = createContext<CodeReview | null>(null)

export const useCodeReviewContext = () => useContext(CodeReviewContext)
