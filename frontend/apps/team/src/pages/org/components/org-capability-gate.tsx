import { type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { Flex, Spinner } from '@blacksmith/ui-kit'
import { useOrgCapabilities, type OrgCapabilitySlug } from '@/api/hooks/organizations'
import { NotAllowedPage } from './not-allowed-page'

interface OrgCapabilityGateProps {
  /** The capability the caller must have to view the wrapped
   *  section. If missing, falls back to `NotAllowedPage` with the
   *  backend-provided reason. */
  capability: OrgCapabilitySlug
  children: ReactNode
}

/**
 * Route-level guard for org-management sections. Wraps a section's
 * content and short-circuits to `NotAllowedPage` when the caller
 * lacks the required capability — the backend already gates the
 * underlying endpoints, this is UX belt-and-suspenders that surfaces
 * the same denial reason without the user having to click a dead row.
 *
 * Renders a small spinner while the capabilities query is pending so
 * we don't flash a "not allowed" state to a manager whose payload
 * hasn't landed yet.
 */
export function OrgCapabilityGate({ capability, children }: OrgCapabilityGateProps) {
  const { workspaceId } = useParams<{ workspaceId: string }>()
  const caps = useOrgCapabilities(workspaceId)

  if (caps.isLoading) {
    return (
      <Flex flex={1} align="center" justify="center" minH="50vh">
        <Spinner />
      </Flex>
    )
  }

  if (!caps.can(capability)) {
    return <NotAllowedPage reason={caps.reason(capability) || "You don't have permission to view this section."} />
  }

  return <>{children}</>
}
