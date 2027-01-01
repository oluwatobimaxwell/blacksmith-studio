import {
  LayoutDashboard,
  Briefcase,
  Gauge,
  KeyRound,
  LayoutGrid,
  Plug,
  Server,
  SlidersHorizontal,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import type { OrgCapabilitySlug } from '@/api/hooks/organizations'
import { Path } from '@/router/paths'

export interface OrgSection {
  slug: string
  label: string
  icon: LucideIcon
  path: Path
  /** Where it is listed: the sidebar's Workspace group, the account menu's full-screen pages, or the settings modal's
   *  Settings (its people among them) or Billing. */
  group: string
  /** The heading it sits under in the settings modal's menu: the workspace itself, or what its agents work with. */
  railGroup?: string
  /** The capability the caller needs to see and reach this section.
   *  Undefined: open to everyone in the workspace. */
  capability?: OrgCapabilitySlug
}

/** The workspace's own pages, in the sidebar. */
export const WORKSPACE_GROUP = 'Workspace'
/** Its settings and its people, one row in the account menu and tabs on each other in the settings modal. */
export const SETTINGS_GROUP = 'Settings'
/** Pages of the workspace reached from a project's sidebar, gated here by who may open them. */
export const SIDEBAR_GROUP = 'Sidebar'
/** The settings modal's menu headings for the settings: the workspace itself and its people, then what its agents
 *  work with. Billing sits under its own. */
export const WORKSPACE_RAIL_GROUP = 'Workspace'
export const AGENTS_RAIL_GROUP = 'Agents'
/** What it costs, in the account menu. */
export const BILLING_GROUP = 'Billing'

// The billing landing entry. Its label follows the deployment's billing
// mode, "Subscription" for plan billing and "Credits" for credit billing,
// resolved in `visibleOrgSections`. One route, two pages.
export const BILLING_OVERVIEW_SLUG = 'settings-billing-subscription'

/**
 * Every page of a workspace outside its projects, in order, and who may
 * see it: the sidebar lists the Workspace group, the account menu the
 * Settings and Billing groups, and each route is gated on the same
 * capability. A section with no `capability` (Overview, Projects,
 * Permissions) is open to everyone in the workspace.
 */
export const ORG_SECTIONS: OrgSection[] = [
  // ── Workspace ────────────────────────────────────────────────────
  {
    // Everyone's home here; its blocks gate themselves.
    slug: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    path: Path.Overview,
    group: WORKSPACE_GROUP,
  },
  {
    // Your projects; every project, for those who can run them.
    slug: 'projects',
    label: 'Projects',
    icon: Briefcase,
    path: Path.Projects,
    group: WORKSPACE_GROUP,
  },
  {
    // What the studio has and what the workspace added; for those who manage its apps.
    slug: 'apps',
    label: 'Apps',
    icon: LayoutGrid,
    path: Path.Apps,
    group: SIDEBAR_GROUP,
    capability: 'can_manage_apps',
  },

  // ── Settings: the workspace and its people, then what its agents work with ──
  {
    slug: 'settings-general',
    label: 'General',
    icon: SlidersHorizontal,
    path: Path.OrgSettingsGeneral,
    group: SETTINGS_GROUP,
    railGroup: WORKSPACE_RAIL_GROUP,
    capability: 'can_manage_org_settings',
  },
  {
    slug: 'members',
    label: 'Members',
    icon: Users,
    path: Path.OrgMembers,
    group: SETTINGS_GROUP,
    railGroup: WORKSPACE_RAIL_GROUP,
    capability: 'can_manage_members',
  },
  {
    slug: 'permissions',
    label: 'Permissions',
    icon: KeyRound,
    path: Path.OrgPermissions,
    group: SETTINGS_GROUP,
    railGroup: WORKSPACE_RAIL_GROUP,
    // No `capability` — the summary tells the caller what they can
    // and can't do here, so anyone can view.
  },
  {
    slug: 'settings-connectors',
    label: 'Connectors',
    icon: Plug,
    path: Path.OrgSettingsConnectors,
    group: SETTINGS_GROUP,
    railGroup: AGENTS_RAIL_GROUP,
    capability: 'can_manage_org_settings',
  },
  {
    // The machines its agents work in: for those who manage the workspace's machines.
    slug: 'settings-sandboxes',
    label: 'Agent computers',
    icon: Server,
    path: Path.OrgSettingsSandboxes,
    group: SETTINGS_GROUP,
    railGroup: AGENTS_RAIL_GROUP,
    capability: 'can_manage_machines',
  },

  // ── Billing ──────────────────────────────────────────────────────
  {
    slug: BILLING_OVERVIEW_SLUG,
    label: 'Subscription',
    icon: Wallet,
    path: Path.OrgSettingsBilling,
    group: BILLING_GROUP,
    capability: 'can_manage_billing',
  },
  {
    slug: 'settings-billing-budgets',
    label: 'Budgets',
    icon: Gauge,
    path: Path.OrgSettingsBudgets,
    group: BILLING_GROUP,
    capability: 'can_manage_billing',
  },
]
