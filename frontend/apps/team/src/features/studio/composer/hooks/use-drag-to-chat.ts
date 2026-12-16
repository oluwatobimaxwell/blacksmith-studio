import type { DragEvent } from 'react'
import { carriesCodePath } from '@blacksmith/common/codebase-explorer'
import { carriesCodeNote } from '../utils/code-note-drag'
import { carriesDesignNote } from '../utils/design-note-drag'
import type { SidePanel } from '../../side-panel/hooks/use-side-panel'

/** A file or folder dragged out of a code tree, or a design note or review comment, brings the chat out beside the page, to be dropped on
 *  its composer. A note comes from the panel itself, so the chat opens once the drag is under way: hiding where it
 *  came from as it starts would end the drag. */
export function useDragToChat(panel: SidePanel, takesCode: boolean, takesNotes: boolean) {
  return (e: DragEvent) => {
    const types = Array.from(e.dataTransfer.types)
    if (takesCode && carriesCodePath(types)) panel.showChat()
    else if (takesNotes && (carriesDesignNote(types) || carriesCodeNote(types))) setTimeout(panel.showChat)
  }
}
