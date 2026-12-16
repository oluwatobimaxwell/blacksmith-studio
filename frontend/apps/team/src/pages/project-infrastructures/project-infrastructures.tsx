import { Outlet } from 'react-router-dom'
import { AddEnvironmentDialog, InfrastructuresScope } from '@blacksmith/common/infrastructures'
import { DEVOPS_CHAT, StudioPanel } from '@/features/studio-panel'
import { useInfrastructuresPage } from './hooks'

/** Infrastructures as a rail page: the environment's page open, the DevOps chat in the right-hand panel or a bar that
 *  opens it, and the one dialog that adds an environment, from the page or its sidebar. The frame draws the sidebar,
 *  with the environment switcher and its pages, beside it. */
export default function ProjectInfrastructuresPage() {
  const section = useInfrastructuresPage()
  return (
    <InfrastructuresScope section={section}>
      <StudioPanel kind={DEVOPS_CHAT}>
        <Outlet />
      </StudioPanel>
      <AddEnvironmentDialog adding={section.adding} />
    </InfrastructuresScope>
  )
}
