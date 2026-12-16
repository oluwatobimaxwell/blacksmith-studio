import { useState } from 'react'
import { PICK_CANCELLED } from '@blacksmith/snip-agent/protocol'
import type { FrameAgent } from '@/features/studio/design/hooks/use-frame-agent'
import type { FramePick } from '@/features/studio/design/utils/snip'

/** Picking an element on the running page, one pick at a time: while it is under way the page outlines what is under
 *  the pointer and a click picks it; toggled again, or Escape in the page, gives up. A new pick ends any other. */
export function useFramePick(agent: FrameAgent, onPicked: (pick: FramePick) => void) {
  const [isPicking, setPicking] = useState(false)
  return {
    isPicking,
    toggle: () => {
      if (isPicking) return agent.unpick()
      agent.unpick()
      setPicking(true)
      agent
        .pick()
        .then(onPicked)
        .catch((error: Error) => {
          if (error.message !== PICK_CANCELLED) console.warn('page pick failed', error)
        })
        .finally(() => setPicking(false))
    },
  }
}
