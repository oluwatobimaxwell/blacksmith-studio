import { Outlet } from 'react-router-dom'
import { AddEnvironmentDialog, InfrastructuresScope } from '@blacksmith/common/infrastructures'
import { ShellPage } from '@blacksmith/common/shell-page'
import { DEVOPS_CHAT, StudioPanel } from '@/features/studio-panel'
import { InfrastructuresHead } from './components'
import { useInfrastructuresPage } from './hooks'

/** Infrastructures beside the studio's sidebar: its head with the environment switcher and the environment's pages as
 *  tabs, the page open under it, the DevOps chat in the right-hand panel or a bar that opens it, and the one dialog that
 *  adds an environment. */
export default function ProjectInfrastructuresPage() {
  const section = useInfrastructuresPage()
  return (
    <InfrastructuresScope section={section}>
      <StudioPanel kind={DEVOPS_CHAT}>
        <ShellPage header={<InfrastructuresHead />}>
          <Outlet />
        </ShellPage>
      </StudioPanel>
      <AddEnvironmentDialog adding={section.adding} />
    </InfrastructuresScope>
  )
}
