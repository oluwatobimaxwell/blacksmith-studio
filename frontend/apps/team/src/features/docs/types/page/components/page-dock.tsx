import { CommentButton } from '../../../comments'
import { ActionDock, ActionDockChoice, CopyButton, SegmentedControl } from '@blacksmith/ui-kit'
import { ArtifactDetails } from '../../../components/artifact-details'
import { AskAgent } from '../../../components/ask-agent'
import { PickElementToggle } from '../../../components/pick-element-toggle'
import type { PageEditorState } from '../hooks/use-page-editor'
import { PREVIEW_CODE_TABS } from '@/shared/utils/preview-code-tabs'
import { SCREEN_WIDTH_CHOICES } from '@/shared/utils/screen-widths'

/** A page's floating bar: the page or its code, the screen it is previewed on, picking an element on it, commenting on it, copying it, its details, and asking the
 *  agent. Saving shows in the title bar. */
export function PageDock({ page }: { page: PageEditorState }) {
  return (
    <ActionDock>
      <SegmentedControl
        options={PREVIEW_CODE_TABS}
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
      {page.pick.canPick && <PickElementToggle pick={page.pick} noun="page" />}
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
