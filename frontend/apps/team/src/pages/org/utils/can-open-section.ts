import type { OrgCapabilitySlug } from '@/api/hooks/organizations'
import type { OrgSection } from './sections'

/** Whether this person may open a section: the capability it asks of them. */
export function canOpenSection(section: OrgSection, can: (capability: OrgCapabilitySlug) => boolean): boolean {
  return !section.capability || can(section.capability)
}
