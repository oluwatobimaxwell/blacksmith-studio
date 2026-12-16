import { useEffect } from 'react'
import type { ArtifactThread } from '@blacksmith/api'
import type { FrameAgent } from '@/features/studio/design/hooks/use-frame-agent'
import type { PinSpot } from '../../../../comments'
import { pagePins, pinnedSelectors } from '../utils/page-pins'

/** The open threads' pins where their elements sit on the running page: the page follows those elements and says
 *  where they are as it scrolls and changes, and stops when there are none. */
export function usePagePins(agent: FrameAgent, canPin: boolean, threads: readonly ArtifactThread[]): PinSpot[] {
  const selectors = canPin ? pinnedSelectors(threads) : []
  const { track } = agent
  useEffect(() => {
    track(selectors)
  }, [track, selectors.join('\n')])
  return canPin ? pagePins(threads, agent.boxes) : []
}
