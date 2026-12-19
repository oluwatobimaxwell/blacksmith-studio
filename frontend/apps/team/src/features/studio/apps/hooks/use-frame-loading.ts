import { useEffect, useState } from 'react'

/** How long the screen takes to fade in over its placeholder, after which the placeholder goes. */
export const FRAME_FADE_MS = 200

/** Where an app's frame is in loading: not yet, loaded and fading in over its placeholder, or settled with the
 *  placeholder gone. */
export function useFrameLoading() {
  const [isLoaded, setLoaded] = useState(false)
  const [isSettled, setSettled] = useState(false)
  useEffect(() => {
    if (!isLoaded) return
    const timer = window.setTimeout(() => setSettled(true), FRAME_FADE_MS)
    return () => window.clearTimeout(timer)
  }, [isLoaded])
  return { isLoaded, isSettled, onLoad: () => setLoaded(true) }
}
