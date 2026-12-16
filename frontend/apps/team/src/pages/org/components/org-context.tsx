import { createContext, useContext, type ReactNode } from 'react'
import type { Organization } from '@blacksmith/api'

/** What everyone in the workspace may read of it: its full record is for its managers. */
export type OrgSummary = Pick<Organization, 'id' | 'name'>

interface OrgContextValue {
  workspaceId: string
  organization: OrgSummary
}

const OrgContext = createContext<OrgContextValue | null>(null)

export function OrgProvider({ value, children }: { value: OrgContextValue; children: ReactNode }) {
  return <OrgContext.Provider value={value}>{children}</OrgContext.Provider>
}

/** The workspace these pages are about, given by `OrgScope`: every
 *  page outside a project runs beneath it, so both fields are present. */
export function useOrgContext(): OrgContextValue {
  const ctx = useContext(OrgContext)
  if (!ctx) {
    throw new Error('useOrgContext must be used inside an OrgProvider.')
  }
  return ctx
}
