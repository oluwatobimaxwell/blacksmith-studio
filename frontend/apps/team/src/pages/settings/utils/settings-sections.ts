import { AlertTriangle, Bell, Github, KeyRound, Palette, UserCircle, type LucideIcon } from 'lucide-react'
import { Path } from '@/router/paths'

export interface UserSettingsSection {
  slug: string
  label: string
  icon: LucideIcon
  path: Path
  /** Group bucket for the sidebar — entries with the same `group`
   *  render under one heading. Default group is "Configuration". */
  group?: string
  danger?: boolean
}

export const USER_SETTINGS_SECTIONS: UserSettingsSection[] = [
  {
    slug: 'account',
    label: 'Account',
    icon: UserCircle,
    path: Path.SettingsAccount,
  },
  {
    slug: 'security',
    label: 'Security',
    icon: KeyRound,
    path: Path.SettingsSecurity,
  },
  {
    slug: 'notifications',
    label: 'Notifications',
    icon: Bell,
    path: Path.SettingsNotifications,
  },
  {
    slug: 'appearance',
    label: 'Appearance',
    icon: Palette,
    path: Path.SettingsAppearance,
  },
  {
    slug: 'integrations',
    label: 'Integrations',
    icon: Github,
    path: Path.SettingsIntegrations,
  },
  {
    slug: 'danger',
    label: 'Danger zone',
    icon: AlertTriangle,
    path: Path.SettingsDanger,
    danger: true,
  },
]
