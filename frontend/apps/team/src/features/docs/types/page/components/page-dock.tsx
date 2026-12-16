import { SquareMousePointer } from 'lucide-react'
import { CommentButton } from '../../../comments'
import { ActionDock, ActionDockChoice, ActionDockToggle, CopyButton, SegmentedControl } from '@blacksmith/ui-kit'
import { ArtifactDetails } from '../../../components/artifact-details'
import { AskAgent } from '../../../components/ask-agent'
import type { PageEditorState } from '../hooks/use-page-editor'
import { PAGE_TABS } from '../utils/page-tabs'
import { SCREEN_WIDTH_CHOICES } from '@/shared/utils/screen-widths'

/** A page's floating bar: the page or its code, the screen it is previewed on, picking an element on it, commenting on it, copying it, its details, and asking the
 *  agent. Saving shows in the title bar. */
export function PageDock({ page }: { page: PageEditorState }) {
  return (
    <ActionDock>
      <SegmentedControl
        options={PAGE_TABS}
        value={page.tab}
        onChange={page.setTab}
        size="xs"
        isFullWidth={false}
        ariaLabel="Show"
      />
      {page.tab === 'preview' && !page.isEmpty && (
        <ActionDockChoice
          options={SCREEN_WIDTH_CHOICES}
          value={page.viewport}
          onChange={page.setViewport}
          ariaLabel="Screen"
        />
      )}
      {page.pick.canPick && (
        <ActionDockToggle
          icon={SquareMousePointer}
          label="Pick an element"
          tooltip={page.pick.isPicking ? 'Click an element on the page, or Esc to stop' : 'Pick an element to change'}
          isPressed={page.pick.isPicking}
          onClick={page.pick.toggle}
        />
      )}
      {page.comments.canComment && (
        <CommentButton
          tooltip="Comment: click an element, or the whole page"
          isPressed={page.comments.isPicking}
          onToggle={page.comments.togglePicking}
        />
      )}
      {page.draft.html && <CopyButton value={page.draft.html} label="Copy HTML" />}
      <ArtifactDetails draft={page.draft} change={page.change} />
      <AskAgent box={page.ask} />
    </ActionDock>
  )
}
