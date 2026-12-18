import type { Ref } from 'react'
import type { ComposerAttach } from '@blacksmith/ui-kit'
import type { CodebaseSource } from '@blacksmith/common/queries/projects'
import type { StudioComposer } from '../hooks/use-studio-composer'
import type { PlusMenuPickers } from '../hooks/use-plus-menu-pickers'
import type { QuickAction } from '../utils/quick-action'
import type { PlusView } from '../utils/plus-view'
import { ArtifactPickerPanel } from './artifact-picker-panel'
import { FilePickerPanel } from './file-picker-panel'
import { PlusMenuCard } from './plus-menu-card'
import { QuickActionsPanel } from './quick-actions-panel'
import { ReviewIssuesPanel } from './review-issues-panel'
import { TicketPickerPanel } from './ticket-picker-panel'
import { UploadKindsPanel } from './upload-kinds-panel'
import { WorkingStylePanel } from './working-style-panel'

interface Props {
  projectId: string
  view: Exclude<PlusView, 'root' | 'mention'>
  attach: ComposerAttach
  composer: StudioComposer
  pickers: PlusMenuPickers
  source: CodebaseSource
  quickActions: readonly QuickAction[]
  /** Set by `useFlyoutTop`: its box, and how far down beside the list it sits. */
  boxRef: Ref<HTMLDivElement>
  top: number | null
}

/** The picker for the `+` menu's line pointed at, as a card of its own beside the list, level with that line. */
export function PlusMenuFlyout({
  projectId,
  view,
  attach,
  composer,
  pickers,
  source,
  quickActions,
  boxRef,
  top,
}: Props) {
  return (
    <PlusMenuCard
      position="absolute"
      ref={boxRef}
      left="calc(100% + 6px)"
      top={top === null ? undefined : `${top}px`}
      bottom={top === null ? 0 : undefined}
      w="380px"
    >
      {view === 'upload' && <UploadKindsPanel attach={attach} onPicked={pickers.close} />}
      {view === 'files' && (
        <FilePickerPanel
          source={source}
          searchRef={pickers.searchRef}
          onPick={composer.fileMention.pick}
          onClose={composer.fileMention.close}
        />
      )}
      {view === 'tickets' && (
        <TicketPickerPanel
          search={pickers.tickets.search}
          onPick={composer.pickTicket}
          onOpenAll={composer.openTickets}
          onClose={pickers.close}
        />
      )}
      {view === 'artifacts' && (
        <ArtifactPickerPanel
          projectId={projectId}
          searchRef={pickers.searchRef}
          onPick={composer.addDoc}
          onClose={pickers.close}
        />
      )}
      {view === 'review' && <ReviewIssuesPanel issues={composer.reviewIssues} onClose={pickers.close} />}
      {view === 'actions' && (
        <QuickActionsPanel
          actions={quickActions}
          searchRef={pickers.searchRef}
          initialQuery={pickers.quick.initialQuery}
          onPick={(action) => {
            pickers.close()
            action.run()
          }}
          onClose={pickers.close}
        />
      )}
      {view === 'style' && <WorkingStylePanel working={pickers.working} onPicked={pickers.close} />}
    </PlusMenuCard>
  )
}
