import { BrandMark } from '@blacksmith/ui-kit'
import { RouteOutlet } from '@blacksmith/common/route-outlet'
import { NotificationsDrawer, useNotificationsDrawer } from '@blacksmith/common/notifications'
import { WorkspaceBrand, WorkspaceLayout, WorkspacePrimaryNav } from '@blacksmith/common'
import { useCurrentWorkspace } from '@blacksmith/common/hooks'
import { BRAND_NAME } from '@/shared/brand'
import { useRouteFlag } from '@/shared/hooks/use-route-flag'
import { WorkspaceAccountSwitcher } from '../components/account-switcher'
import { TopBarFrame } from '../components/top-bar-frame'
import { GithubDisconnectedBanner } from './components/github-disconnected-banner'
import { YourProjectsNav } from './components/your-projects-nav'
import { useWorkspaceNav } from './hooks/use-workspace-nav'

/** Shared with the project sidebar, so collapsing it on one stays
 *  collapsed on the other. */
const SIDEBAR_COLLAPSED_KEY = 'project-sidebar:collapsed'

/**
 * Chrome for the workspace outside any one project: its overview (under a top bar in place of the sidebar, as a route
 * with `hasTopBar` asks),
 * projects, people, settings and billing, and the ceremonies before a
 * project is ready. The same sidebar a project has, so moving between
 * the two keeps it where it was: the workspace at its head, its own
 * pages, then the reader's projects to open straight into, and the
 * account and workspace switcher at its foot.
 *
 * The GitHub banner mounts without a `projectId` here so the OAuth-
 * missing case is discoverable on the workspace's pages,
 * users don't have to first navigate into a project to be told their
 * account needs reconnecting.
 */
export function WorkspaceOrgLayout() {
  const sections = useWorkspaceNav()
  const notifications = useNotificationsDrawer()
  const { workspace } = useCurrentWorkspace()
  const hideRail = useRouteFlag('hideRail')
  const hasTopBar = useRouteFlag('hasTopBar')

  if (hideRail) {
    return <RouteOutlet />
  }
  // The overview lists every project itself, so the sidebar of them would only repeat it.
  if (hasTopBar) {
    return (
      <TopBarFrame banner={<GithubDisconnectedBanner />}>
        <RouteOutlet />
      </TopBarFrame>
    )
  }

  return (
    <WorkspaceLayout
      collapseStorageKey={SIDEBAR_COLLAPSED_KEY}
      topBar={
        <>
          <GithubDisconnectedBanner />
        </>
      }
      sidebarBrand={
        <WorkspaceBrand workspace={workspace} eyebrow={BRAND_NAME} mark={<BrandMark boxSize="32px" aria-hidden />} />
      }
      sidebarContent={
        <>
          <WorkspacePrimaryNav sections={sections} />
          <YourProjectsNav />
        </>
      }
      sidebarFooter={<WorkspaceAccountSwitcher />}
      // Opened by a link to `?notifications=1`: the old inbox page's
      // address lands here.
      extras={<NotificationsDrawer isOpen={notifications.isOpen} onClose={notifications.close} />}
    >
      <RouteOutlet />
    </WorkspaceLayout>
  )
}
