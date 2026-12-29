import { useEffect } from 'react'
import { useStableCallback } from '@/shared/hooks'
import { isTypingTarget } from '@/shared/utils'
import { useIsTabShown } from '../../screen/hooks/use-is-tab-shown'
import { designKeyAction } from '../utils/design-modes'
import type { DesignModes } from './use-design-modes'
import type { DesignNoteComposerState } from './use-design-note-composer'

/** The Design page's keys, while the studio has the focus rather than the page in the frame: V back to using the page,
 *  P to pick an element, S to snip it, N to write a note. None while a note is being written or a field typed in, or
 *  while the page is kept behind another tab. */
export function useDesignShortcuts(composer: DesignNoteComposerState, modes: DesignModes) {
  const isShown = useIsTabShown()
  const onKey = useStableCallback((event: KeyboardEvent) => {
    if (
      !isShown ||
      !composer.canWrite ||
      composer.isOpen ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      isTypingTarget(event.target)
    )
      return
    const action = designKeyAction(event.key)
    if (action === 'browse' && !modes.isBrowsing) modes.browse()
    else if (action === 'pick' && modes.canPick) modes.pick()
    else if (action === 'snip' && modes.canSnip) modes.snip()
    else if (action === 'note') composer.open()
    else return
    event.preventDefault()
  })
  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onKey])
}
