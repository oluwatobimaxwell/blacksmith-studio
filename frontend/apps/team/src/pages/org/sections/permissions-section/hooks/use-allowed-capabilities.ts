import { useMemo } from 'react'
import { useOrgCapabilities, type RoleCapabilitySlug } from '@/api/hooks/organizations'
import { ORG_CAPABILITY_LABELS } from '@blacksmith/common/org'

export interface AllowedCapabilities {
  allowed: RoleCapabilitySlug[]
  isLoading: boolean
  /** The caller can do some of it, but not all — worth telling them
   *  how to ask for the rest. */
  missingSome: boolean
}

/** What this caller may do here, in the order the labels declare. */
export function useAllowedCapabilities(workspaceId: string | undefined): AllowedCapabilities {
  const caps = useOrgCapabilities(workspaceId)
  const capabilities = caps.capabilities

  const allowed = useMemo<RoleCapabilitySlug[]>(() => {
    if (!capabilities) return []
    const slugs = Object.keys(ORG_CAPABILITY_LABELS) as RoleCapabilitySlug[]
    return slugs.filter((slug) => capabilities[slug]?.state)
  }, [capabilities])

  return {
    allowed,
    isLoading: caps.isLoading && !capabilities,
    missingSome: capabilities !== undefined && allowed.length < Object.keys(ORG_CAPABILITY_LABELS).length,
  }
}
