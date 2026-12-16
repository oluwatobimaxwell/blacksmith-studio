import { Alert, Button, EmptyState, Flex, RecordList, Skeleton, type RecordPagingMode } from '@blacksmith/ui-kit'
import { useMemo } from 'react'
import { Plus, Upload, Users } from 'lucide-react'
import {
  organizationsEnrollmentsListOptions,
  organizationsManagersListOptions,
  parseApiError,
  useApiQuery,
  type Enrollment,
  type ManagerRoleEnum,
} from '@blacksmith/api'
import { useCurrentUserId } from '../../use-current-user-id'
import { MemberRow } from './member-row'

export interface OrgMembersListProps {
  orgId: string
  /** Fires when the empty-state's primary "Invite member" CTA is
   *  clicked. Wired to the shared invite-modal disclosure. */
  onInviteEmpty?: () => void
  /** Fires when the empty-state's secondary "Bulk invite" CTA is
   *  clicked. Wired to the shared bulk-invite disclosure. */
  onBulkInviteEmpty?: () => void
  /** Optional row click — the caller usually navigates to a
   *  member-detail page (not every consumer has one). */
  onRowClick?: (member: Enrollment) => void
  /** How many members at a time. */
  pageSize?: number
  /** How the rest of the roster is reached. */
  paging?: RecordPagingMode
}

const PAGE_SIZE = 15

/** A member row's shape while it loads: a face and two lines. */
function memberSkeleton() {
  return (
    <Flex align="center" gap="md" px="lg" py="md">
      <Skeleton height="32px" width="32px" borderRadius="full" />
      <Flex direction="column" gap="sm" flex="1">
        <Skeleton height="14px" width="30%" borderRadius="sm" />
        <Skeleton height="11px" width="45%" borderRadius="sm" />
      </Flex>
    </Flex>
  )
}

/**
 * Members list body — resend / revoke live inline on each row, an
 * empty state fires the two invite callbacks. Revoked rows are
 * filtered out (they stay in the database for audit but shouldn't
 * clutter the working roster).
 */
export function OrgMembersList({
  orgId,
  onInviteEmpty,
  onBulkInviteEmpty,
  onRowClick,
  pageSize = PAGE_SIZE,
  paging = 'pages',
}: OrgMembersListProps) {
  const query = useApiQuery(organizationsEnrollmentsListOptions({ path: { org_id: orgId } }))
  // Managers carry the role; members (enrollments) don't. Map role by
  // user id so each member row can show its role and protect owners.
  const managersQuery = useApiQuery(organizationsManagersListOptions({ path: { org_id: orgId } }))
  const currentUserId = useCurrentUserId()
  const roleByUser = useMemo(() => {
    const map = new Map<number, ManagerRoleEnum>()
    for (const mgr of managersQuery.data ?? []) {
      if (mgr.user != null) map.set(mgr.user, mgr.role)
    }
    return map
  }, [managersQuery.data])
  const rows = useMemo(() => (query.data ?? []).filter((m) => m.status !== 'removed'), [query.data])
  const errorMessage = query.error ? parseApiError(query.error).message : null

  if (errorMessage) {
    return (
      <Alert intent="danger" title="Couldn't load members">
        {errorMessage}
      </Alert>
    )
  }

  return (
    <RecordList
      items={rows}
      isLoading={query.isLoading}
      renderSkeleton={memberSkeleton}
      pageSize={pageSize}
      paging={paging}
      getItemKey={(member) => member.id}
      renderItem={(member) => (
        <MemberRow
          member={member}
          orgId={orgId}
          role={member.user != null ? roleByUser.get(member.user) : undefined}
          currentUserId={currentUserId}
          onClick={onRowClick}
        />
      )}
      emptyState={
        <EmptyState
          icon={<Users size={20} />}
          title="No members yet"
          description="Invite developers one at a time, or upload a CSV to bring the whole cohort in at once."
          action={
            (onInviteEmpty || onBulkInviteEmpty) && (
              <Flex gap="sm">
                {onBulkInviteEmpty && (
                  <Button variant="subtle" leftIcon={<Upload size={14} aria-hidden />} onClick={onBulkInviteEmpty}>
                    Bulk invite
                  </Button>
                )}
                {onInviteEmpty && (
                  <Button variant="primary" leftIcon={<Plus size={14} aria-hidden />} onClick={onInviteEmpty}>
                    Invite member
                  </Button>
                )}
              </Flex>
            )
          }
        />
      }
    />
  )
}
