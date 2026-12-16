import { createContext, useContext } from 'react'
import type { StudioQa } from '../../hooks/use-studio-qa'

/** The ticket's QA checklist, for the parts of the studio that show it. */
export const QaContext = createContext<StudioQa | null>(null)

/** The test cases where a studio shows them; null for a chat drawn outside one, such as the Security page's. */
export function useOptionalQa(): StudioQa | null {
  return useContext(QaContext)
}

export function useQa(): StudioQa {
  const qa = useContext(QaContext)
  if (!qa) throw new Error('useQa needs the studio screen above it')
  return qa
}
