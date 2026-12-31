import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'
import { FirstSectionRedirect } from '@/shared/components/first-section-redirect'
import { Path } from '@/router/paths'
import OrgLegacyRedirect from './org-legacy-redirect'
import { OrgCapabilityGate } from './components/org-capability-gate'
import { OrgSectionGate } from './components/org-section-gate'
import { WorkspaceRedirect } from './components/workspace-redirect'
import { WorkspaceSettingsModal } from './components/workspace-settings-modal'
import { OrgBillingProvider } from './sections/billing-section'

const BillingSection = lazy(() => import('./sections/billing-section'))
const BudgetsSection = lazy(() => import('./sections/budgets-section'))
const TeamProjectDetailPage = lazy(() => import('./team-project-detail/team-project-detail'))
const ConnectorsSection = lazy(() => import('./sections/connectors-section'))
const DangerSection = lazy(() => import('./sections/danger-section'))
const GeneralSection = lazy(() => import('./sections/general-section'))
const PermissionsSection = lazy(() => import('./sections/permissions-section'))
const SandboxesSection = lazy(() => import('./sections/sandboxes-section'))
const MemberDetailSection = lazy(() => import('./sections/member-detail-section'))
const MembersSection = lazy(() => import('./sections/members-section'))
const OverviewSection = lazy(() => import('./sections/overview-section'))

/**
 * The workspace's pages outside its projects, inside the workspace's own
 * layout and `OrgScope`: the overview at its root, then its settings, people and billing in a modal of their own. Each page sits behind its section's
 * gate, the rule that lists it in the sidebar or the account menu.
 * Overview and Permissions are open to all.
 *
 * Settings are tabs on each other, each with an address of its own.
 */
export const orgRoutes: RouteObject[] = [
  // Under a top bar, with no sidebar: the page lists the projects the sidebar would.
  { path: Path.Overview, element: <OverviewSection />, handle: { hasTopBar: true } },
  {
    // A modal of their own, over the page they were opened from.
    path: Path.OrgSettings,
    element: <WorkspaceSettingsModal />,
    children: [
      // General first; someone who cannot open it is told why there.
      { index: true, element: <FirstSectionRedirect to="general" /> },
      {
        path: 'general',
        element: (
          <OrgSectionGate slug="settings-general">
            <GeneralSection />
          </OrgSectionGate>
        ),
      },
      {
        // A member opens over the list: closing is a navigation back to it.
        path: 'members',
        element: (
          <OrgSectionGate slug="members">
            <MembersSection />
          </OrgSectionGate>
        ),
        children: [{ path: ':memberId', element: <MemberDetailSection /> }],
      },
      {
        path: 'connectors',
        element: (
          <OrgSectionGate slug="settings-connectors">
            <ConnectorsSection />
          </OrgSectionGate>
        ),
      },
      {
        path: 'sandboxes',
        element: (
          <OrgSectionGate slug="settings-sandboxes">
            <SandboxesSection />
          </OrgSectionGate>
        ),
      },
      { path: 'permissions', element: <PermissionsSection /> },
      {
        path: 'danger',
        element: (
          <OrgSectionGate slug="settings-danger">
            <DangerSection />
          </OrgSectionGate>
        ),
      },
      {
        path: 'billing',
        element: (
          <OrgSectionGate slug="settings-billing-subscription">
            <OrgBillingProvider>
              <BillingSection />
            </OrgBillingProvider>
          </OrgSectionGate>
        ),
      },
      {
        path: 'budgets',
        element: (
          <OrgSectionGate slug="settings-billing-budgets">
            <OrgBillingProvider>
              <BudgetsSection />
            </OrgBillingProvider>
          </OrgSectionGate>
        ),
      },
    ],
  },
  {
    // The members moved into the settings modal; their old addresses lead there.
    path: Path.OrgMembersLegacy,
    children: [
      { index: true, element: <WorkspaceRedirect to={Path.OrgMembers} /> },
      { path: ':memberId', element: <WorkspaceRedirect to={Path.OrgMemberDetail} /> },
    ],
  },
  {
    // Billing moved into the settings modal; its old addresses lead there.
    path: Path.OrgBilling,
    children: [
      { index: true, element: <WorkspaceRedirect to={Path.OrgSettingsBilling} /> },
      { path: 'subscription', element: <WorkspaceRedirect to={Path.OrgSettingsBilling} /> },
      { path: 'budgets', element: <WorkspaceRedirect to={Path.OrgSettingsBudgets} /> },
    ],
  },
]

/** A project the reader is not on, its roster and daily updates over the Projects list, for someone who can run
 *  the workspace's projects. */
export const projectRosterRoutes: RouteObject[] = [
  {
    path: Path.ProjectRoster,
    element: (
      <OrgCapabilityGate capability="can_manage_team_projects">
        <TeamProjectDetailPage />
      </OrgCapabilityGate>
    ),
  },
]

/** The org area's addresses from before it joined the workspace. */
export const orgLegacyRoutes: RouteObject[] = [{ path: Path.OrgLegacy, element: <OrgLegacyRedirect /> }]
