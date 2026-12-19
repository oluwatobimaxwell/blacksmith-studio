import { EmptyState, RecordList } from '@blacksmith/ui-kit'
import type { AllowedCapability } from '../hooks/use-allowed-capabilities'
import { PermissionRow } from './permission-row'

interface Props {
  allowed: AllowedCapability[]
}

/** Everything the caller's role can do here. There are a fixed few,
 *  so the list is never paged. */
export function PermissionsList({ allowed }: Props) {
  return (
    <RecordList
      items={allowed}
      getItemKey={({ slug }) => slug}
      renderItem={({ label, description }) => <PermissionRow label={label} description={description} />}
      emptyState={
        <EmptyState
          title="No permissions yet"
          description="Your role on this workspace doesn't grant any org-management capabilities."
        />
      }
    />
  )
}
