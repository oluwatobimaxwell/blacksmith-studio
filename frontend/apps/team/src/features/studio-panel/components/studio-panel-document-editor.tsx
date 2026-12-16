import { AssistedDocumentEditor, type AssistedDocumentEditorProps } from '@blacksmith/common/document-editor'
import { useStudioPanelDrops } from '../hooks/use-studio-panel-drops'
import { useStudioPanelFor } from '../hooks/use-studio-panel-for'
import { PANEL_WIDTH, PANEL_WIDTH_KEY } from '../utils/panel-keys'
import type { StudioPanelKind } from '../utils/studio-panel-kind'
import { StudioPanelContent } from './studio-panel-content'
import { StudioPanelHeader } from './studio-panel-header'
import { StudioPanelLauncher } from './studio-panel-launcher'
import { StudioPanelProviders } from './studio-panel-providers'

interface Props extends Omit<AssistedDocumentEditorProps, 'sidePanel' | 'floating'> {
  /** The plain chat as this editor has it: its openers, and how the agent's writing shows in it. */
  kind: StudioPanelKind
}

/** A task, sprint plan or doc to write in, with the agent's plain chat beside it, the same one every page has: what it
 *  writes for this editor lands in the page, for the person to check and save. */
export function StudioPanelDocumentEditor({ kind, ...editor }: Props) {
  const { projectId, hasPanel, panel } = useStudioPanelFor(kind)
  const drops = useStudioPanelDrops(projectId, panel)
  return (
    <StudioPanelProviders panel={panel} drops={drops}>
      <AssistedDocumentEditor
        {...editor}
        floating={hasPanel && !panel.isOpen && <StudioPanelLauncher panel={panel} drop={drops.task} />}
        sidePanel={
          hasPanel
            ? {
                isOpen: panel.isOpen,
                onClose: panel.close,
                header: <StudioPanelHeader panel={panel} />,
                content: <StudioPanelContent projectId={projectId} panel={panel} drops={drops} />,
                width: PANEL_WIDTH,
                persistWidthKey: PANEL_WIDTH_KEY,
              }
            : undefined
        }
      />
    </StudioPanelProviders>
  )
}
