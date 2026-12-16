import { useCallback, useMemo } from 'react'
import {
  organizationsCapabilitiesRetrieveOptions,
  useApiQuery,
  type CapabilityResult,
  type OrgCapabilitiesMap,
} from '@blacksmith/api'

/**
 * Every capability slug the backend registers. Derived from the
 * generated `OrgCapabilitiesMap` so adding a new capability on the
 * backend (and a `blacksmith sync`) automatically widens this type
 * — no manual FE catch-up required.
 */
export type OrgCapabilitySlug = keyof OrgCapabilitiesMap

/** What the workspace's plan includes (`plan.*`), whoever is asking. */
type PlanCapabilitySlug = Extract<OrgCapabilitySlug, `plan.${string}`>

/** What the caller's role on the workspace lets them do. */
export type RoleCapabilitySlug = Exclude<OrgCapabilitySlug, PlanCapabilitySlug>

export interface UseOrgCapabilitiesResult {
  /** The full capability payload keyed by slug. Undefined while the
   *  query is pending or when `workspaceId` is empty. */
  capabilities: OrgCapabilitiesMap | undefined
  /** `caps.can('can_manage_members')` — quick boolean. Returns
   *  false while loading or when the capability isn't registered
   *  server-side, so gated affordances stay hidden by default. */
  can: (slug: OrgCapabilitySlug) => boolean
  /** `caps.reason('can_manage_billing')` — the denial reason to
   *  surface in a tooltip / disabled-state hint. Empty string when
   *  the capability is allowed. */
  reason: (slug: OrgCapabilitySlug) => string
  /** Full `CapabilityResult` for a slug — use when both the state
   *  AND the reason are needed together. */
  result: (slug: OrgCapabilitySlug) => CapabilityResult | undefined

  // Per-capability booleans — the same result as `can('slug')`, but
  // as typed properties so components that gate several rows at
  // once can pull them off in one destructure.
  canManageMembers: boolean
  canManagePrograms: boolean
  canManageTeamProjects: boolean
  canManageManagers: boolean
  canManageOrgSettings: boolean
  canManageBilling: boolean
  canManageOrgDanger: boolean

  // Aggregated groups — kept here so every consumer (rail, popover
  // menu, submenus) computes them the same way.
  /** Members + Team projects + Managers — the team-stewardship
   *  bucket in the popover / rail. */
  hasTeamGroup: boolean
  /** General + Billing + Danger — the settings bucket. */
  hasSettingsGroup: boolean
  /** True when the caller has any registered capability at all —
   *  i.e., is some kind of manager on this org. */
  hasAny: boolean

  isLoading: boolean
  isError: boolean
  errorMessage: string | null
}

/**
 * The caller's capabilities on an organisation. Backed by
 * `GET /api/organizations/<workspaceId>/capabilities/`.
 *
 * Missing / empty `workspaceId` disables the query. Callers gate
 * admin affordances behind `caps.can(slug)` (or the named
 * `canManageX` shortcuts) which return false while loading — so no
 * admin row flashes for a non-manager on first render.
 */
export function useOrgCapabilities(workspaceId: string | undefined): UseOrgCapabilitiesResult {
  const query = useApiQuery({
    ...organizationsCapabilitiesRetrieveOptions({
      path: { org_id: workspaceId ?? '' },
    }),
    enabled: !!workspaceId,
  })

  const capabilities = query.data?.capabilities

  const can = useCallback((slug: OrgCapabilitySlug): boolean => capabilities?.[slug]?.state ?? false, [capabilities])
  const reason = useCallback((slug: OrgCapabilitySlug): string => capabilities?.[slug]?.reason ?? '', [capabilities])
  const result = useCallback(
    (slug: OrgCapabilitySlug): CapabilityResult | undefined => capabilities?.[slug],
    [capabilities],
  )

  const derived = useMemo(() => {
    const canManageMembers = capabilities?.can_manage_members?.state ?? false
    const canManagePrograms = capabilities?.can_manage_programs?.state ?? false
    const canManageTeamProjects = capabilities?.can_manage_team_projects?.state ?? false
    const canManageManagers = capabilities?.can_manage_managers?.state ?? false
    const canManageOrgSettings = capabilities?.can_manage_org_settings?.state ?? false
    const canManageBilling = capabilities?.can_manage_billing?.state ?? false
    const canManageOrgDanger = capabilities?.can_manage_org_danger?.state ?? false
    const hasTeamGroup = canManageMembers || canManageTeamProjects || canManageManagers
    const hasSettingsGroup = canManageOrgSettings || canManageBilling || canManageOrgDanger
    const hasAny = hasTeamGroup || hasSettingsGroup
    return {
      canManageMembers,
      canManagePrograms,
      canManageTeamProjects,
      canManageManagers,
      canManageOrgSettings,
      canManageBilling,
      canManageOrgDanger,
      hasTeamGroup,
      hasSettingsGroup,
      hasAny,
    }
  }, [capabilities])

  return {
    capabilities,
    can,
    reason,
    result,
    ...derived,
    isLoading: query.isLoading,
    isError: query.isError,
    errorMessage: query.errorMessage,
  }
}
