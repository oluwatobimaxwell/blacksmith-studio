import { useElementWidth } from '@blacksmith/common/hooks'
import type { ArtifactCommentsState } from './use-artifact-comments'

const MARGIN_MIN_VIEW_WIDTH = 1100

/** Whether the artifact's view (`viewRef`) has room for comment cards beside it, and picking a thread from the
 *  artifact itself (`pick`): where there is no room, that opens the Comments panel on it. */
export function useMarginRoom(comments: ArtifactCommentsState) {
  const view = useElementWidth()
  const hasRoom = view.width >= MARGIN_MIN_VIEW_WIDTH
  const pick = (key: string | null) => {
    comments.select(key)
    if (key && !hasRoom) comments.panel.open()
  }
  return { viewRef: view.ref, hasRoom, pick }
}
