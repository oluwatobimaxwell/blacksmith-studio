import { createContext, useContext } from 'react'
import type { QuickActionsRequest } from '../hooks/use-quick-actions-request'

/** The studio's ask to open the composer's quick actions, for the overview to make and the composer to answer. */
export const QuickActionsRequestContext = createContext<QuickActionsRequest | null>(null)

export function useQuickActionsRequestContext(): QuickActionsRequest | null {
  return useContext(QuickActionsRequestContext)
}
