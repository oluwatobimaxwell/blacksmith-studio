import type { DragEventHandler, ReactNode } from 'react'
import { PanelHost } from '@blacksmith/ui-kit'
import { ProjectBarNotifications } from '@blacksmith/common/project-home'
import { BAR_HEIGHT } from '@/shared/components/studio-frame'
import { useCurrentProject } from '@/shared/hooks'
import { ChatsBarSwitch } from '@/features/studio-panel'
import { StudioBar } from '@/features/studio/screen/components/header/studio-bar'
import { StudioBareBar } from '@/features/studio/screen/components/header/studio-bare-bar'
import { StudioDetails } from '@/features/studio/screen/components/layout/studio-details'
import { WorkStudioLayout } from '@/features/studio/screen/components/layout/work-studio-layout'
import { StudioPane } from '@/features/studio/screen/components/pane/studio-pane'
import type { StudioSideState } from '@/features/studio/screen/hooks/use-studio-side'
import type { StudioTabsState } from '@/features/studio/screen/hooks/use-studio-tabs'
import { shownSide } from '@/features/studio/screen/utils/studio-side'
import type { StudioStatus } from '@/features/studio/screen/utils/studio-status'
import type { ChatsSidebarState } from '@/features/studio-shell'

interface Props {
  title: string
  /** Where the chat stands, under the title. */
  status: StudioStatus
  onLeave: () => void
  /** Nothing said in the chat yet: the chat alone, its bar bare but for the chats' switch, nothing beside it. */
  isUnstarted?: boolean
  /** The chats down the left, shown and hidden from the bar's left end. */
  sidebar: ChatsSidebarState
  /** What is beside the chat, and its switches. */
  side: StudioSideState
  /** What the details panel holds. */
  details: ReactNode
  /** The conversation, in the middle. */
  chat: ReactNode
  tabs: StudioTabsState
  /** The open tab's page; none with no tab open. */
  page: ReactNode
  /** A step picked in the chat, in a tab of its own; none when none is. */
  step?: ReactNode
  /** Outside apps' tabs, kept loaded under the page. */
  kept?: ReactNode
  onDragStart?: DragEventHandler
  /** Dialogs and the like, outside the frame. */
  children?: ReactNode
}

/** The studio on any chat, beside the person's chats: the bar (bare until something is said, with the project's
 *  notifications), the chat, the details on the right and the tabs, neither shown until something is said; a panel the bar opens, such as the notifications,
 *  slides in beside it all. */
export function StudioScreenShell({
  title,
  status,
  onLeave,
  isUnstarted = false,
  sidebar,
  side,
  details,
  chat,
  tabs,
  page,
  step = null,
  kept = null,
  onDragStart,
  children,
}: Props) {
  const { projectId } = useCurrentProject()
  const panel = <StudioDetails>{details}</StudioDetails>
  return (
    <PanelHost headerHeight={BAR_HEIGHT}>
      <WorkStudioLayout
        onDragStart={onDragStart}
        side={shownSide(side.side, isUnstarted)}
        isPhone={side.isPhone}
        header={
          isUnstarted ? (
            <StudioBareBar
              leading={!sidebar.isOpen && <ChatsBarSwitch isOpen={sidebar.isOpen} onToggle={sidebar.toggle} />}
              trailing={<ProjectBarNotifications projectId={projectId} />}
            />
          ) : (
            <StudioBar
              title={title}
              status={status}
              backLabel="Back to the project"
              onBack={onLeave}
              side={side}
              leading={<ChatsBarSwitch isOpen={sidebar.isOpen} onToggle={sidebar.toggle} />}
              details={panel}
            />
          )
        }
        chat={chat}
        details={panel}
        pane={
          <StudioPane
            tabs={tabs}
            side={side}
            leading={<ChatsBarSwitch isOpen={sidebar.isOpen} onToggle={sidebar.toggle} foldGap="xs" />}
            page={page}
            step={step}
            kept={kept}
          />
        }
      >
        {children}
      </WorkStudioLayout>
    </PanelHost>
  )
}
