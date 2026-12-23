import {
  AlertTriangle,
  Briefcase,
  Columns3,
  Code2,
  Github,
  Plug,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Workflow,
  type LucideIcon,
} from 'lucide-react'
import { Path } from '@/router/paths'
import { canManage, canManageMembers, isFlow, type SectionAccess, type SectionRule } from './section-access'

export interface SettingsSection {
  slug: string
  label: string
  icon: LucideIcon
  path: Path
  /** Rail bucket name. Omitted entries fall under the default
   *  "Configuration" group. */
  group?: string
  danger?: boolean
  /** When the project shows this section: in the rail and at its URL.
   *  Always, when omitted. */
  isAvailable?: SectionRule
}

export const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    slug: 'general',
    label: 'General',
    icon: SlidersHorizontal,
    path: Path.ProjectSettingsGeneral,
  },
  {
    slug: 'work',
    label: 'Work',
    icon: Workflow,
    path: Path.ProjectSettingsWork,
  },
  {
    slug: 'flow',
    label: 'Flow',
    icon: Columns3,
    path: Path.ProjectSettingsFlow,
    isAvailable: isFlow,
  },
  {
    slug: 'workspace',
    label: 'Overview',
    icon: Briefcase,
    path: Path.ProjectSettingsWorkspace,
    group: 'Workspace',
    isAvailable: canManageMembers,
  },
  {
    slug: 'members',
    label: 'Members',
    icon: Users,
    path: Path.ProjectSettingsMembers,
    group: 'Workspace',
    isAvailable: canManageMembers,
  },

  {
    slug: 'github',
    label: 'GitHub',
    icon: Github,
    path: Path.ProjectSettingsGithub,
    group: 'Code',
  },
  {
    slug: 'codebase-access',
    label: 'Code Sandbox',
    icon: Code2,
    path: Path.ProjectSettingsCodebaseAccess,
    group: 'Code',
  },
  {
    slug: 'connectors',
    label: 'Connectors',
    icon: Plug,
    path: Path.ProjectSettingsConnectors,
    group: 'Code',
  },
  {
    slug: 'security',
    label: 'Security',
    icon: ShieldCheck,
    path: Path.ProjectSettingsSecurity,
    group: 'Code',
  },
  {
    slug: 'danger',
    label: 'Danger zone',
    icon: AlertTriangle,
    path: Path.ProjectSettingsDanger,
    danger: true,
    isAvailable: canManage,
  },
]

/** The sections this project shows. */
export function availableSections(access: SectionAccess): SettingsSection[] {
  return SETTINGS_SECTIONS.filter((section) => section.isAvailable?.(access) ?? true)
}

/** The section a settings URL is on, by its slug. */
export function sectionAt(pathname: string): SettingsSection | undefined {
  const slug = pathname.split('/settings/')[1]?.split('/')[0]
  return SETTINGS_SECTIONS.find((section) => section.slug === slug)
}
