import { useState } from 'react'
import { useArtifactStarters } from '../../../hooks/use-artifact-starters'
import { WHITEBOARD_TIPS, type WhiteboardTip } from '../utils/whiteboard-tips'

/** The tip an empty board opens with, a different one each time it is opened, and asking the agent for it. */
export function useWhiteboardTip(onAskAgent: ((request: string) => void) | undefined) {
  const [tip] = useState<WhiteboardTip>(() => WHITEBOARD_TIPS[Math.floor(Math.random() * WHITEBOARD_TIPS.length)]!)
  const starters = useArtifactStarters<WhiteboardTip>(onAskAgent)
  return {
    tip,
    canAsk: starters.canAsk,
    isAsked: starters.asked !== null,
    ask: () => starters.ask(tip),
  }
}

export type WhiteboardTipState = ReturnType<typeof useWhiteboardTip>
