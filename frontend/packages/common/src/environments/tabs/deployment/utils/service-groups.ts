import type { LiveDotIntent } from '@blacksmith/ui-kit'
import { containerStatus } from './container-status'
import type { ServiceRowItem } from './service-rows'

/** A service with every copy of it that runs, the copy in the worst shape standing for them all. */
export interface ServiceGroup {
  key: string
  copies: ServiceRowItem[]
  worst: ServiceRowItem
}

const SEVERITY: Record<LiveDotIntent, number> = {
  danger: 5,
  warning: 4,
  working: 3,
  pending: 2,
  primary: 1,
  success: 0,
}

/** The services as one entry each, in the order their first copy comes, with their copies under them. */
export function serviceGroups(items: readonly ServiceRowItem[]): ServiceGroup[] {
  const groups = new Map<string, ServiceRowItem[]>()
  for (const item of items) {
    const key = item.container.service || item.container.name
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return [...groups].map(([key, copies]) => ({
    key,
    copies,
    worst: copies.reduce((worst, copy) =>
      SEVERITY[containerStatus(copy.container).dot] > SEVERITY[containerStatus(worst.container).dot] ? copy : worst,
    ),
  }))
}
