import type { ReactNode } from 'react'
import type { OutsideApp } from '@blacksmith/api'
import { outsideAppIcon } from './app-icon'

/** Who an app is, as it is shown: its name, its own logo where it has one, and its icon. */
export interface AppIdentity {
  name: string
  logoUrl: string
  icon: ReactNode
}

export const appIdentityOf = (outside: OutsideApp): AppIdentity => ({
  name: outside.name,
  logoUrl: outside.profile.logo_url,
  icon: outsideAppIcon(outside.group.icon),
})
