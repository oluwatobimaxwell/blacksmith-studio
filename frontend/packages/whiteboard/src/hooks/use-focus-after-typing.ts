import { useEffect, useRef } from 'react'
import { useBoard } from '../store/board-store-context'

/** The board taking focus back when typing words ends and focus went nowhere, as when Escape or Enter close the words
 *  editor, so its keys keep working. */
export function useFocusAfterTyping<T extends HTMLElement>() {
  const surface = useRef<T>(null)
  const isTyping = useBoard((state) => state.editing !== null)
  useEffect(() => {
    if (isTyping) return
    const focused = document.activeElement
    if (!focused || focused === document.body) surface.current?.focus()
  }, [isTyping])
  return surface
}
