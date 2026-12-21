import { useMemo, useState } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { useShortcut } from '@blacksmith/common/shortcuts'
import type { FrameAgent } from '@/features/studio/design/hooks/use-frame-agent'
import { useArtifactComments, useCommentDraft, type PlacedComment } from '../../../../comments'
import { useFramePick } from '@/features/studio/design/hooks/use-frame-pick'
import { pageCommentType } from '../utils/page-comment-type'
import { pickedQuote } from '../utils/picked-quote'

/** Where a comment on the whole page sits: in from the page's top right corner, far enough for its pin to show whole
 *  above and beside it. */
const PAGE_CORNER = { right: 56, top: 48 }

/** Comments on a page: pressing Comment outlines the element under the pointer on the running page, and a click opens a
 *  new comment on it for the agent; or the comment can be on the whole page. Escape or Comment again stops. Its threads
 *  show as pins on the page and in the Comments panel; choosing one in the panel scrolls the page to it. Comments
 *  start only while the page shows running, with the agent there to ask. */
export function usePageComments(
  doc: ProjectDocument,
  agent: FrameAgent,
  onAsk: ((request: string) => void) | undefined,
  isShown: boolean,
) {
  const type = useMemo(() => pageCommentType(agent.reveal), [agent.reveal])
  const comments = useArtifactComments(doc, type)
  const [placed, setPlaced] = useState<PlacedComment | null>(null)
  const draft = useCommentDraft(doc, placed, () => setPlaced(null), onAsk ?? (() => undefined), comments.select)
  const pick = useFramePick(agent, ({ element, area }) =>
    setPlaced({
      anchor: { selector: element.selector },
      quote: pickedQuote(element),
      left: area.x + area.width,
      top: area.y,
    }),
  )
  useShortcut('Escape', agent.unpick, pick.isPicking)

  const start = () => {
    setPlaced(null)
    comments.select(null)
  }

  return {
    comments,
    draft,
    placed,
    isPicking: pick.isPicking,
    canComment: Boolean(onAsk) && isShown && agent.canPick,
    /** Whether the page can show pins: a thread on an element otherwise shows only in the panel. */
    canPin: isShown && agent.canTrack,
    togglePicking: () => {
      if (!pick.isPicking) start()
      pick.toggle()
    },
    commentOnPage: () => {
      start()
      agent.unpick()
      const width = agent.frame.current?.clientWidth ?? 0
      setPlaced({ anchor: {}, quote: 'The page', left: Math.max(0, width - PAGE_CORNER.right), top: PAGE_CORNER.top })
    },
  }
}

export type PageCommentsState = ReturnType<typeof usePageComments>
