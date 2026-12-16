import { createElement, type ReactNode } from 'react'
import { Boxes, HardDrive, LayoutDashboard, Settings } from 'lucide-react'
import type { Machine } from '@blacksmith/api'
import { machineContainers } from './machine-containers'

/** A server page's tabs: at a glance with its charts, what runs on it, its disk, and changing or removing it. */
export type ServerPageTab = 'overview' | 'containers' | 'disk' | 'settings'

const TABS: readonly ServerPageTab[] = ['overview', 'containers', 'disk', 'settings']

/** The tabs, named, what runs on it counted; one waiting to connect has only its overview and settings. */
export function serverPageTabs(machine: Machine): { value: ServerPageTab; label: string; icon: ReactNode }[] {
  const count = machineContainers(machine).length
  const icon = (Icon: typeof Boxes) => createElement(Icon, { size: 14, 'aria-hidden': true })
  const all = [
    { value: 'overview' as const, label: 'Overview', icon: icon(LayoutDashboard) },
    { value: 'containers' as const, label: count ? `Containers · ${count}` : 'Containers', icon: icon(Boxes) },
    { value: 'disk' as const, label: 'Disk', icon: icon(HardDrive) },
    { value: 'settings' as const, label: 'Settings', icon: icon(Settings) },
  ]
  return machine.state === 'waiting' ? all.filter((tab) => tab.value === 'overview' || tab.value === 'settings') : all
}

/** The tab the address names, or the overview. */
export function serverPageTab(value: string): ServerPageTab {
  return (TABS as readonly string[]).includes(value) ? (value as ServerPageTab) : 'overview'
}
