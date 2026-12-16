import { useEffect } from 'react'
import { isWordsUi } from '../editing/is-words-ui'

/** Typing ends once something outside the words, their bar and its menus is pressed or focused. */
export function useFinishOnLeave(isTyping: boolean, finish: () => void) {
  useEffect(() => {
    if (!isTyping) return
    const leave = (event: Event) => {
      if (!isWordsUi(event.target)) finish()
    }
    document.addEventListener('pointerdown', leave, true)
    document.addEventListener('focusin', leave)
    return () => {
      document.removeEventListener('pointerdown', leave, true)
      document.removeEventListener('focusin', leave)
    }
  }, [isTyping, finish])
}
