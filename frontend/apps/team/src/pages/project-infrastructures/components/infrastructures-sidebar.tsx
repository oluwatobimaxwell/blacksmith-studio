import {
  EnvironmentServersCard,
  EnvironmentSidebarBody,
  type EnvironmentSidebarModel,
} from '@/features/infrastructures'
import { StudioInnerSidebar } from '@/shared/components/studio-frame'

/** The Infrastructures page's own list: the environment open and its pages, and what it runs on at the foot. */
export function InfrastructuresSidebar({ sidebar }: { sidebar: EnvironmentSidebarModel }) {
  return (
    <StudioInnerSidebar title="Infrastructures" footer={<EnvironmentServersCard {...sidebar.servers} />}>
      <EnvironmentSidebarBody sidebar={sidebar} />
    </StudioInnerSidebar>
  )
}
