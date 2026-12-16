import { useState } from 'react'

/** The chat's test cases card: whether its list is unfolded, and the case open in its drawer. Its own, not the Test
 *  cases tab's, so a tab open beside the chat does not open a second drawer. */
export function useQaChecklistCard() {
  const [isOpen, setOpen] = useState(true)
  const [caseId, setCaseId] = useState<string | null>(null)
  return {
    isOpen,
    toggle: () => setOpen((was) => !was),
    caseId,
    openCase: setCaseId,
    closeCase: () => setCaseId(null),
  }
}
