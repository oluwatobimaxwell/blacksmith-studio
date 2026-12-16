import { useEffect, useRef } from 'react'
import { firstChange } from '../utils/first-change'

interface FrameReveal {
  isReady: boolean
  reveal: (selector: string) => void
}

/** Follows the agent through a page while it works on it: each version it saves runs, and once the page has loaded,
 *  the preview is brought to the first part that version changed. */
export function usePageFollow(html: string, isFollowing: boolean, frame: FrameReveal) {
  const before = useRef(html)
  const pending = useRef<string | null>(null)
  useEffect(() => {
    if (before.current === html) return
    if (isFollowing) pending.current = firstChange(before.current, html)
    before.current = html
  }, [html, isFollowing])
  const { isReady, reveal } = frame
  useEffect(() => {
    if (!isReady || !pending.current) return
    reveal(pending.current)
    pending.current = null
  }, [isReady, reveal, html])
}
