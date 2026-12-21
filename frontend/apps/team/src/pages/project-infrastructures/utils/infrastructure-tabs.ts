import { Server } from 'lucide-react'
import type { RouteTab } from '@blacksmith/common/route-tabs'
import {
  ENVIRONMENT_SECTIONS,
  environmentSectionHref,
  SERVERS_SEGMENT,
  type EnvironmentSection,
} from '@blacksmith/common/infrastructures'

const SERVERS: Pick<EnvironmentSection, 'segment' | 'label' | 'icon'> = {
  segment: SERVERS_SEGMENT,
  label: 'Servers',
  icon: Server,
}

/** An environment's pages as tabs: what it is doing, what it runs on, then how it is set up. */
export function infrastructureTabs(environmentHref: string): RouteTab[] {
  const activity = ENVIRONMENT_SECTIONS.filter((section) => section.group === 'Activity')
  const configure = ENVIRONMENT_SECTIONS.filter((section) => section.group === 'Configure')
  return [...activity, SERVERS, ...configure].map((section) => ({
    label: section.label,
    icon: section.icon,
    href: environmentSectionHref(environmentHref, section.segment),
  }))
}
