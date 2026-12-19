import { useMemo } from 'react'
import type { OrgRoleCapabilityResult } from '@blacksmith/api'
import { useOrgCapabilities, type OrgCapabilitySlug } from '@/api/hooks/organizations'

export type AllowedCapability = Pick<OrgRoleCapabilityResult, 'label' | 'description'> & {
  slug: OrgCapabilitySlug
}

export interface AllowedCapabilities {
  allowed: AllowedCapability[]
  isLoading: boolean
  missingSome: boolean
}

export function useAllowedCapabilities(workspaceId: string | undefined): AllowedCapabilities {
  const { capabilities, isLoading } = useOrgCapabilities(workspaceId)

  const summary = useMemo(() => {
    const allowed: AllowedCapability[] = []
    let missingSome = false
    if (capabilities) {
      for (const slug of Object.keys(capabilities) as OrgCapabilitySlug[]) {
        const capability = capabilities[slug]
        if (!capability || !('label' in capability)) continue
        if (capability.state) {
          allowed.push({ slug, label: capability.label, description: capability.description })
        } else {
          missingSome = true
        }
      }
    }
    return { allowed, missingSome }
  }, [capabilities])

  return { ...summary, isLoading: isLoading && !capabilities }
}
