import { useState } from 'react'

/** Where in the studio's bar a page puts its own title and actions, and whether one has. */
export function useStudioBarState() {
  const [node, setNode] = useState<HTMLElement | null>(null)
  const [isFilled, setFilled] = useState(false)
  return { node, setNode, isFilled, setFilled }
}

export type StudioBarState = ReturnType<typeof useStudioBarState>
