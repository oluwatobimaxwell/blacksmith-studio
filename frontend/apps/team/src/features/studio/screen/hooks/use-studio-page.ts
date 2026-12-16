import { useMemo } from 'react'
import { useStableCallback } from '@/shared/hooks'
import { studioActions, useStudioView } from '@/stores'
import { openTabsOf } from '../utils/open-tabs'
import type { StudioPage } from '../utils/studio-pages'
import { subjectId, type StudioSubject } from '../utils/studio-subject'
import { tabPageOf } from '../utils/tab-keys'
import { closeTab, moveTab, openCode, openCodeSearch, openNewTab, openTab, showTab } from '../utils/tab-moves'

/** Which tab beside the chat is shown, which others are open, by key, and opening, showing and closing them, in the
 *  studio on a chat. Artifacts and Tickets may each be open in more than one tab. A file pointed at in the chat opens
 *  on the Code tab, and so does the code search, in its explorer. */
export function useStudioPage(subject: StudioSubject) {
  const id = subjectId(subject)
  const shownKey = useStudioView(id, 'page')
  const listed = useStudioView(id, 'tabs')
  const tabs = useMemo(() => openTabsOf(listed, shownKey), [listed, shownKey])
  return {
    /** The page shown; none for the chat alone. */
    page: tabPageOf(shownKey),
    /** The key of the tab shown; '' for the chat alone. */
    shownKey: tabs.includes(shownKey) ? shownKey : '',
    tabs,
    /** A page shown, in its tab or a new one beside the others; none for the chat alone with the tabs kept. */
    open: useStableCallback((next: StudioPage | null) => studioActions.move(id, (view) => openTab(view, next))),
    /** A new tab of a page that opens in more than one, beside the others. */
    openNew: useStableCallback((page: StudioPage) => studioActions.move(id, (view) => openNewTab(view, page))),
    /** An open tab shown, as it was left. */
    show: useStableCallback((key: string) => studioActions.move(id, (view) => showTab(view, key))),
    /** A tab shut, showing the one beside it when it was the one shown. */
    close: useStableCallback((key: string) => studioActions.move(id, (view) => closeTab(view, key))),
    /** A tab dragged to where another is. */
    move: useStableCallback((moving: string, target: string) =>
      studioActions.move(id, (view) => moveTab(view, moving, target)),
    ),
    /** Opens a file on the Code tab, at a line when given, or the tab alone for a folder. */
    openCode: useStableCallback((path: string | null, line?: number) =>
      studioActions.move(id, (view) => openCode(view, path, line)),
    ),
    /** The Code tab with the cursor in its explorer's search. */
    openCodeSearch: useStableCallback(() => studioActions.move(id, openCodeSearch)),
  }
}
