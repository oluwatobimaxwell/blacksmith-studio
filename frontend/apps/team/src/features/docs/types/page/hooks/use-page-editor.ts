import { useMemo, useRef, useState } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { useArtifactFileText } from '@blacksmith/common/queries/project-docs'
import { useFrameAgent } from '@/features/studio/design/hooks/use-frame-agent'
import { useArtifactAgent } from '../../../hooks/use-artifact-agent'
import { useArtifactDraft } from '../../../hooks/use-artifact-draft'
import { useOfferDetailsEdit } from '../../../hooks/use-offer-details-edit'
import { useArtifactStarters } from '../../../hooks/use-artifact-starters'
import { useAskAgentBox } from '../../../hooks/use-ask-agent-box'
import { PAGE_DRAFT } from '../../../utils/page-draft'
import type { PreviewCodeTab } from '@/shared/utils/preview-code-tabs'
import type { ScreenWidth } from '@/shared/utils/screen-widths'
import { withSleekScrollbars } from '../utils/with-sleek-scrollbars'
import { withSnipAgent } from '../utils/with-snip-agent'
import { usePageComments } from '../comments/hooks/use-page-comments'
import { usePageFollow } from './use-page-follow'
import { useAskPick } from '@/features/studio/design/hooks/use-ask-pick'

/** A page made in place: its HTML, read from storage, as a draft that saves itself straight back there after a pause;
 *  whether it shows running or as its code; the HTML the running page shows, which moves on only while it is on
 *  screen, with sleek scrollbars and our snip script so an element on it can be picked; asking the agent for a
 *  change, to the page or to an element picked on it; its comments; and its title and summary offered to the Details panel. */
export function usePageEditor(doc: ProjectDocument, onAskAgent?: (request: string) => void) {
  const file = useArtifactFileText(doc)
  const editing = useArtifactDraft(doc, PAGE_DRAFT, file.data)
  useOfferDetailsEdit(editing.draft, editing.change)
  const [tab, setTab] = useState<PreviewCodeTab>('preview')
  const [viewport, setViewport] = useState<ScreenWidth>('desktop')
  const shown = useRef(editing.draft.html)
  if (tab === 'preview') shown.current = editing.draft.html
  const previewHtml = shown.current
  const running = useMemo(() => withSleekScrollbars(withSnipAgent(previewHtml, window.location.origin)), [previewHtml])
  const agent = useFrameAgent('', undefined, { isInline: true })
  const ask = useAskAgentBox(onAskAgent)
  const starters = useArtifactStarters(onAskAgent)
  const isEmpty = previewHtml.trim() === ''
  const isShown = tab === 'preview' && !isEmpty
  const pick = useAskPick(agent, ask, isShown)
  const comments = usePageComments(doc, agent, onAskAgent, isShown)
  const worker = useArtifactAgent(doc)
  usePageFollow(previewHtml, worker.isWorking && isShown, agent)
  return {
    draft: editing.draft,
    change: editing.change,
    /** Only before the page's HTML has ever arrived: a newer version is read with the last one still shown. */
    isLoading: file.isLoading,
    loadError: file.error?.message ?? '',
    tab,
    setTab,
    /** The screen the page is previewed on. */
    viewport,
    setViewport,
    /** The agent at work on the page, asked from inside it: the preview follows each version it saves. */
    worker,
    /** The page as it is on screen: the HTML it shows, and the document the frame runs, with sleek scrollbars and our
     *  snip script. */
    previewHtml,
    running,
    /** Its HTML on screen is empty: the page has nothing in it yet. */
    isEmpty,
    starters,
    frame: { ref: agent.frame, onLoad: agent.onLoad },
    agent,
    ask,
    pick,
    comments,
  }
}

export type PageEditorState = ReturnType<typeof usePageEditor>
