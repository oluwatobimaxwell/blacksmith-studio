import type { ArtifactCommentType } from '../../../../comments'
import { pageSelector } from './page-anchor'

/** A page's comments: started on an element picked on the running page or on the whole page, and a thread chosen in
 *  the panel scrolled into view on the page. The agent answers by changing the page itself, so a page takes no
 *  suggestions. */
export function pageCommentType(reveal: (selector: string) => void): ArtifactCommentType {
  return {
    howToComment: 'Press Comment on the bar, then click an element on the page, or comment on the whole page.',
    reveal: (thread) => {
      const selector = pageSelector(thread.anchor)
      if (selector) reveal(selector)
    },
  }
}
