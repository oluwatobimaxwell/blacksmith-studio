import type { BillingMode } from '@blacksmith/common/queries/billing'
import type { OrgCapabilitySlug } from '@/api/hooks/organizations'
import { BILLING_SECTION_LABELS } from './billing-section-labels'
import { canOpenSection } from './can-open-section'
import { BILLING_OVERVIEW_SLUG, ORG_SECTIONS, type OrgSection } from './sections'

interface Viewer {
  /** Whether the person can do what a section asks of them. */
  can: (capability: OrgCapabilitySlug) => boolean
  /** What the workspace buys, which names the billing entry. */
  billingMode: BillingMode | undefined
}

/** The workspace's sections this person may see. */
export function visibleOrgSections({ can, billingMode }: Viewer): OrgSection[] {
  const billingLabel = billingMode && BILLING_SECTION_LABELS[billingMode]
  return ORG_SECTIONS.filter((section) => canOpenSection(section, can)).map((section) =>
    section.slug === BILLING_OVERVIEW_SLUG && billingLabel ? { ...section, label: billingLabel } : section,
  )
}
