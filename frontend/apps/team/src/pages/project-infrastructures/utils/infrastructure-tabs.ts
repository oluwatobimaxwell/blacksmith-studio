import type { PageTab } from '@blacksmith/common/route-tabs'
import {
  ENVIRONMENT_SECTIONS,
  environmentSectionHref,
  SERVERS_SEGMENT,
  type EnvironmentSection,
} from '@blacksmith/common/infrastructures'

const SERVERS: Pick<EnvironmentSection, 'segment' | 'label'> = {
  segment: SERVERS_SEGMENT,
  label: 'Servers',
}

/** An environment's pages as tabs: what it is doing, what it runs on, then how it is set up. */
export function infrastructureTabs(environmentHref: string): PageTab[] {
  const activity = ENVIRONMENT_SECTIONS.filter((section) => section.group === 'Activity')
  const configure = ENVIRONMENT_SECTIONS.filter((section) => section.group === 'Configure')
  return [...activity, SERVERS, ...configure].map((section) => ({
    label: section.label,
    href: environmentSectionHref(environmentHref, section.segment),
  }))
}
