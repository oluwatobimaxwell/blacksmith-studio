import { ActionDock, ActionDockChoice, SegmentedControl } from '@blacksmith/ui-kit'
import { AskAgent } from '@/features/docs/components/ask-agent'
import { PickElementToggle } from '@/features/docs/components/pick-element-toggle'
import { PREVIEW_CODE_TABS } from '@/shared/utils/preview-code-tabs'
import { SCREEN_WIDTH_CHOICES } from '@/shared/utils/screen-widths'
import type { EditableAppTab } from '../hooks/use-editable-app-tab'

/** An app's floating bar, for someone who can edit it: its screen or its code, the screen it is previewed on, picking
 *  an element on it, and asking the agent for a change. */
export function AppDock({ tab }: { tab: EditableAppTab }) {
  return (
    <ActionDock>
      <SegmentedControl
        options={PREVIEW_CODE_TABS}
        value={tab.view}
        onChange={tab.showView}
        size="xs"
        isFullWidth={false}
        ariaLabel="Show"
      />
      {tab.view === 'preview' && (
        <ActionDockChoice
          options={SCREEN_WIDTH_CHOICES}
          value={tab.viewport}
          onChange={tab.setViewport}
          ariaLabel="Screen"
        />
      )}
      {tab.pick.canPick && <PickElementToggle pick={tab.pick} noun="app" />}
      <AskAgent box={tab.ask} />
    </ActionDock>
  )
}
