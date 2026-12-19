import { useState } from 'react'
import { useStudioView } from '@/stores'
import { isOutsidePage, type OutsidePage, type StudioPage } from '../../screen/utils/studio-pages'

/** The outside apps' tabs whose screens stay loaded in this chat: each one shown since the chat opened, while its tab
 *  stays open. A frame taken off the page loads again from the start, so these are hidden rather than dropped; a tab
 *  closed is let go, so opening it again starts it afresh when it is shown. */
export function useKeptAppPages(chatId: string, page: StudioPage | null): readonly OutsidePage[] {
  const tabs = useStudioView(chatId, 'tabs')
  const [shown, setShown] = useState<readonly OutsidePage[]>([])
  const open = shown.filter((each) => each === page || tabs.includes(each))
  const kept = isOutsidePage(page) && !open.includes(page) ? [...open, page] : open
  if (kept.length !== shown.length || kept.some((each, at) => each !== shown[at])) setShown(kept)
  return kept
}
