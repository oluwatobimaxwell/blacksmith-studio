import { useState } from 'react'
import { useStudioView } from '@/stores'
import { isKeptPage, type StudioPage } from '../utils/studio-pages'

/** The tabs whose pages stay drawn in this chat while another is shown: each one shown since the chat opened that is
 *  kept (`isKeptPage`), while its tab stays open. A frame taken off the page loads again from the start, and an editor
 *  loses what was typed in it, so these are hidden rather than dropped; a tab closed is let go, so opening it again
 *  starts it afresh when it is shown. */
export function useKeptPages(chatId: string, page: StudioPage | null): readonly StudioPage[] {
  const tabs = useStudioView(chatId, 'tabs')
  const [shown, setShown] = useState<readonly StudioPage[]>([])
  const open = shown.filter((each) => each === page || tabs.includes(each))
  const kept = page !== null && isKeptPage(page) && !open.includes(page) ? [...open, page] : open
  if (kept.length !== shown.length || kept.some((each, at) => each !== shown[at])) setShown(kept)
  return kept
}
