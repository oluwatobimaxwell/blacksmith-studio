import { useEffect, useState } from 'react'
import { FRAME_FADE_MS } from '../utils/frame-fade'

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
