import { createContext } from 'react'

export interface PageWidth {
  isWide: boolean
  toggle: () => void
}

/** The page's width, for a `PageWidthToggle` placed in it; null outside a page that can be widened. */
export const PageWidthContext = createContext<PageWidth | null>(null)
