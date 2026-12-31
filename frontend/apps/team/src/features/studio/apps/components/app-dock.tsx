import { Settings } from 'lucide-react'
import { ActionDock, ActionDockChoice, ActionDockToggle, SegmentedControl } from '@blacksmith/ui-kit'
import { AskAgent } from '@/features/docs/components/ask-agent'
import { PickElementToggle } from '@/features/docs/components/pick-element-toggle'
import { PREVIEW_CODE_TABS } from '@/shared/utils/preview-code-tabs'
import { SCREEN_WIDTH_CHOICES } from '@/shared/utils/screen-widths'
import type { EditableAppTab } from '../hooks/use-editable-app-tab'
import { fullScreenToggle } from '../utils/full-screen-toggle'

/** An app's floating bar, for someone who can edit it: its screen or its code, the screen it is previewed on, picking
 *  an element on it, the app full screen or back, its details, and asking the agent for a change; over the screen and anything the screen opens. */
export function AppDock({ tab }: { tab: EditableAppTab }) {
  return (
    // Above the app's frame even while it rises over Studio's bars for a drawer or dialog it opened, so picking an
    // element and asking the agent reach what is in that drawer too.
    <ActionDock zIndex="popover">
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
      <ActionDockToggle
        {...fullScreenToggle(tab.fullScreen.isOpen)}
        isPressed={tab.fullScreen.isOpen}
        onClick={tab.fullScreen.onToggle}
      />
      <ActionDockToggle
        icon={Settings}
        label="App details"
        tooltip="Name, description and where it sits in Studio"
        isPressed={tab.details.isOpen}
        onClick={tab.details.open}
      />
      <AskAgent box={tab.ask} />
    </ActionDock>
  )
}
