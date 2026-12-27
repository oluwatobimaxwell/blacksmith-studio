import { useState } from 'react'

/** A test case open in a drawer of the card's own, apart from the Test cases tab's; none while it is shut. */
export function useCaseDrawer() {
  const [caseId, setCaseId] = useState<string | null>(null)
  return { caseId, openCase: setCaseId, closeCase: () => setCaseId(null) }
}
