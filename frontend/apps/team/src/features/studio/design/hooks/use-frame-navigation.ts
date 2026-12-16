import { useEffect, useRef, useState } from 'react'
import type { FrameAgent } from './use-frame-agent'

/**
 * The address the Design page's frame starts at, and the frame taken to each address opened after: from the bar, or a
 * note. An address the page itself reported, as the reviewer clicked around, is where the frame already is, so it is
 * left alone rather than loaded again.
 */
export function useFrameNavigation(agent: FrameAgent, address: string) {
  const [src] = useState(address)
  const shown = useRef(address)
  const { frame, page } = agent

  useEffect(() => {
    if (address === shown.current) return
    shown.current = address
    if (address !== page.current && frame.current) frame.current.src = address
  }, [address, frame, page])

  return src
}
