import {
  EnvironmentServersCard,
  EnvironmentSidebarBody,
  type EnvironmentSidebarModel,
} from '@/features/infrastructures'
import { InnerSidebarPanel, InnerSidebarToggle, SUB_BAR_HEIGHT } from '@/shared/components/studio-frame'

interface Props {
  sidebar: EnvironmentSidebarModel
  /** Folds the panel away, leaving the page open. */
  onFold: () => void
}

/** Beside the environment's page, as the Infrastructures page's sidebar: the environment open in its switcher, its
 *  pages, and what it runs on at the foot; each opens beside it. */
export function InfrastructuresPanel({ sidebar, onFold }: Props) {
  return (
    <InnerSidebarPanel
      headHeight={SUB_BAR_HEIGHT}
      title="Infrastructures"
      action={<InnerSidebarToggle isCollapsed={false} onToggle={onFold} side="right" label="Hide the environments" />}
      footer={<EnvironmentServersCard {...sidebar.servers} />}
    >
      <EnvironmentSidebarBody sidebar={sidebar} />
    </InnerSidebarPanel>
  )
}
