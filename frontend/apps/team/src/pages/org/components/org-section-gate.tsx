import { type ReactNode } from 'react'
import { Flex, Spinner } from '@blacksmith/ui-kit'
import { useOrgCapabilities } from '@/api/hooks/organizations'
import { canOpenSection } from '../utils/can-open-section'
import { ORG_SECTIONS } from '../utils/sections'
import { NotAllowedPage } from './not-allowed-page'
import { useOrgContext } from './org-context'

interface OrgSectionGateProps {
  /** The section the page belongs to, by its slug in `ORG_SECTIONS`. */
  slug: string
  children: ReactNode
}

/**
 * A page opened by its address only for someone its section is listed
 * for: the same rule as the sidebar and the account menu, so an address
 * typed in says why rather than showing an empty page.
 */
export function OrgSectionGate({ slug, children }: OrgSectionGateProps) {
  const { workspaceId } = useOrgContext()
  const caps = useOrgCapabilities(workspaceId)
  const section = ORG_SECTIONS.find((each) => each.slug === slug)

  if (caps.isLoading) {
    return (
      <Flex flex={1} align="center" justify="center" minH="50vh">
        <Spinner />
      </Flex>
    )
  }
  if (!section || !canOpenSection(section, caps.can)) {
    const reason = section?.capability && caps.reason(section.capability)
    return <NotAllowedPage reason={reason || "You don't have permission to view this section."} />
  }
  return <>{children}</>
}
