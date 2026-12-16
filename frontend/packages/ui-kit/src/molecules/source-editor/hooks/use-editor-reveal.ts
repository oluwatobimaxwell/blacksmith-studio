import { useState } from 'react'
import { nextFrame, whenColoured } from '../utils'

/** Waited for Prism's colours before Monaco is shown, at most: past it, Monaco shows with its own until they come. */
const COLOUR_WAIT_MS = 400

/** Monaco shown over the placeholder only once it has drawn its first lines in Prism's colours, faded in, and the
 *  placeholder dropped once the fade is done. */
export function useEditorReveal() {
  const [shown, setShown] = useState(false)
  const [settled, setSettled] = useState(false)
  return {
    shown,
    settled,
    /** After Monaco mounts the model at `uri`: its colours, then two frames to paint them. */
    reveal: async (uri: string) => {
      await Promise.race([whenColoured(uri), new Promise((resolve) => setTimeout(resolve, COLOUR_WAIT_MS))])
      await nextFrame()
      await nextFrame()
      setShown(true)
    },
    onFadeEnd: () => shown && setSettled(true),
  }
}
