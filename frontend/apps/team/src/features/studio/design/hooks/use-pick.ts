import { useEffect, useState } from 'react'
import { PICK_CANCELLED, type PickedElement } from '@blacksmith/snip-agent/protocol'
import { useToast } from '@blacksmith/ui-kit'
import type { FrameAgentLink } from '../utils/snip'

interface Args {
  agent: FrameAgentLink | null
  onPicked: (file: File, element: PickedElement) => void
}

/**
 * Picking an element on the Design page's framed page: the page outlines the one under the pointer, a click picks it,
 * drawn as it is on screen and described, and it goes on as a screenshot with its element. Escape, in the page or the
 * studio, gives up quietly. Only on a page whose snip script can pick.
 */
export function usePick({ agent, onPicked }: Args) {
  const toast = useToast()
  const [isPicking, setIsPicking] = useState(false)
  const cancel = () => {
    agent?.unpick()
    setIsPicking(false)
  }

  useEffect(() => {
    if (!isPicking) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancel()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  return {
    isSupported: agent?.canPick === true,
    isPicking,
    start: () => {
      if (!agent?.canPick || isPicking) return
      setIsPicking(true)
      agent.pick().then(
        ({ png, element }) => {
          setIsPicking(false)
          onPicked(new File([png], 'element.png', { type: 'image/png' }), element)
        },
        (error: Error) => {
          setIsPicking(false)
          if (error.message !== PICK_CANCELLED)
            toast({ intent: 'danger', title: 'Could not pick the element', description: error.message })
        },
      )
    },
    cancel,
  }
}

export type PickState = ReturnType<typeof usePick>
