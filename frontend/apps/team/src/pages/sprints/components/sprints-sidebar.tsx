import { StudioInnerSidebar } from '@/shared/components/studio-frame'
import { NewSprintButton } from '@/shared/components/new-sprint-button'
import type { SprintsSidebarModel } from '../hooks'
import { SprintsSidebarBody } from './sprints-sidebar-body'

/** The project's work beside its pages, with a way to plan a new sprint. */
export function SprintsSidebar(sidebar: SprintsSidebarModel) {
  return (
    <StudioInnerSidebar title="Work" action={<NewSprintButton />}>
      <SprintsSidebarBody {...sidebar} />
    </StudioInnerSidebar>
  )
}
