import { useMemo } from 'react'
import { useStableCallback } from '@/shared/hooks'
import { useStudioField } from '@/stores'
import { selectionFor, selectionRef } from '../utils/selection-for'
import { type PanelSelection } from '../utils/panel-selection'
import { type TimelineItem } from '../../conversation/utils/timeline-types'

export type { PanelSelection }

/**
 * A step or test case picked in the chat, kept with the view of the chat `ownerId` names. It is kept as a
 * reference and read back from the chat, so work still going shows as it is now.
 */
export function useSidePanel(ownerId: string, items: readonly TimelineItem[]) {
  const [step, setStep] = useStudioField(ownerId, 'step')
  const selection = useMemo(() => selectionFor(step || null, items), [step, items])

  // Fixed identities: `open` reaches every card in the chat.
  const open = useStableCallback((next: PanelSelection) => setStep(selectionRef(next)))
  const closeStep = useStableCallback(() => setStep(''))

  return useMemo(() => ({ selection, open, closeStep, showChat: closeStep }), [selection, open, closeStep])
}

export type SidePanel = ReturnType<typeof useSidePanel>
