import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import { studioActions, useStudioView } from '@/stores'
import type { ScreenWidth } from '@/shared/utils/screen-widths'

/** Where design review is looking: the page open in the frame and the width it is shown at. Kept with the chat's
 *  view, so the Design page and the notes beside it agree, and a note can take the frame back to where it was seen. */
export function useDesignPlace(target: ChatTarget) {
  const id = chatOwnerId(target)
  return {
    /** The page opened, or '' for the site's own front page. */
    at: useStudioView(id, 'at'),
    width: useStudioView(id, 'width') as ScreenWidth,
    open: (address: string, width?: ScreenWidth) =>
      studioActions.update(id, { at: address, ...(width ? { width } : {}) }),
    setWidth: (width: ScreenWidth) => studioActions.update(id, { width }),
  }
}
