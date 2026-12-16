import { EmptyState, RecordList } from '@blacksmith/ui-kit'
import type { RoleCapabilitySlug } from '@/api/hooks/organizations'
import { PermissionRow } from './permission-row'

interface Props {
  allowed: RoleCapabilitySlug[]
}

/** Everything the caller's role can do here. There are a fixed few,
 *  so the list is never paged. */
export function PermissionsList({ allowed }: Props) {
  return (
    <RecordList
      items={allowed}
      getItemKey={(slug) => slug}
      renderItem={(slug) => <PermissionRow slug={slug} />}
      emptyState={
        <EmptyState
          title="No permissions yet"
          description="Your role on this workspace doesn't grant any org-management capabilities."
        />
      }
    />
  )
}
