import { useMemo } from 'react'
import { useBelowBreakpoint, useStableCallback } from '@/shared/hooks'
import { studioActions, useStudioView } from '@/stores'
import { useLocalStorage } from '@blacksmith/ui-kit'
import { isPaneShown, studioSideOf, type StudioSide } from '../utils/studio-side'
import { subjectId, type StudioSubject } from '../utils/studio-subject'

/** What is shown beside the chat, kept with the chat's view: the details, the tabs, or nothing. The tabs while one is open
 *  or a step is picked, the details otherwise; on a phone, where the chat takes the screen, nothing until asked. Whether
 *  the tabs take the full width is one choice for every tab and chat, kept in this browser. */
export function useStudioSide(subject: StudioSubject, hasTab: boolean) {
  const id = subjectId(subject)
  const isPhone = useBelowBreakpoint('md')
  const [isFull, setFull] = useLocalStorage('studio:tabs-full-width', false)
  const named = useStudioView(id, 'side')
  const side = studioSideOf(named, hasTab ? 'pane' : isPhone ? 'none' : 'details', isFull)
  const show = useStableCallback((next: StudioSide) =>
    studioActions.update(id, { side: next === side ? 'none' : next }),
  )
  const togglePane = useStableCallback(() => studioActions.update(id, { side: isPaneShown(side) ? 'none' : 'pane' }))
  /** The tabs the full width with the chat folded away, or back beside it, this chat's own full width let go too. */
  const toggleFull = useStableCallback(() => {
    if (side !== 'full') return setFull(true)
    setFull(false)
    if (named === 'full') studioActions.update(id, { side: 'pane' })
  })
  /** Brings the chat into view: on a phone, by putting away what covers it. */
  const showChat = useStableCallback(() => {
    if (isPhone) studioActions.update(id, { side: 'none' })
  })
  return useMemo(
    () => ({ side, isPhone, toggleDetails: () => show('details'), togglePane, toggleFull, showChat }),
    [side, isPhone, show, togglePane, toggleFull, showChat],
  )
}

export type StudioSideState = ReturnType<typeof useStudioSide>
