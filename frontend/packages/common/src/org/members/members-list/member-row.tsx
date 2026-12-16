import { ActionMenu, Avatar, Badge, Flex, IconButton, RecordRow, Text } from '@blacksmith/ui-kit'
import { MoreHorizontal, RotateCcw } from 'lucide-react'
import type { Enrollment, ManagerRoleEnum } from '@blacksmith/api'
import { formatRelativeTime } from '../../../utils'
import { ROLE_INTENT, ROLE_LABEL } from '../../managers/role-labels'
import { PersonMetaLine } from '../../person-meta-line'
import { useMemberRow } from './use-member-row'

export interface MemberRowProps {
  orgId: string
  member: Enrollment
  /** The member's org role when they also hold a manager role; plain
   *  members render as "Member". */
  role?: ManagerRoleEnum | null
  /** The signed-in user's id, so their own row reads "(you)". */
  currentUserId?: number | null
  /** Optional row click — usually opens the member. When omitted, the
   *  row is a static line (the resend menu still fires). */
  onClick?: (member: Enrollment) => void
}

/**
 * One row in the members list. Identity + role + join/invited stamp on
 * the left, and — for an invite that has not landed — a way to send it
 * again.
 *
 * Removing somebody used to sit in a menu on this row, two clicks from
 * a list you scan. It is on the member's own surface now, under a
 * danger heading, where whoever reaches for it has read the person
 * first.
 */
export function MemberRow({ orgId, member, role, currentUserId, onClick }: MemberRowProps) {
  const { isInvited, email, displayName, isBusy, onResend } = useMemberRow({
    orgId,
    member,
  })

  const isYou = member.user != null && member.user === currentUserId
  // An invite that has not landed is the only thing a row still acts
  // on; everything else is a decision made on the member's own page.
  const hasActions = isInvited

  const stamp = formatRelativeTime(isInvited ? member.invited_at : member.accepted_at)

  return (
    <RecordRow
      title={isInvited ? email : displayName}
      titleAfter={
        <>
          {isYou && (
            <Text as="span" fontSize="12px" color="ink.faint" flexShrink={0}>
              (you)
            </Text>
          )}
          {isInvited && <Badge intent="warning">Pending</Badge>}
        </>
      }
      subtitle={
        <PersonMetaLine
          subLine={!isInvited && member.user_email ? email : null}
          metaLabel={isInvited ? 'Invited' : 'Joined'}
          metaValue={stamp}
        />
      }
      start={<Avatar size="sm" name={displayName || email} src={member.user_avatar_url || undefined} />}
      onClick={onClick ? () => onClick(member) : undefined}
      // A row holding the resend menu nests a button, which a button
      // cannot hold — it becomes a div that answers to Enter, and
      // gives up the chevron because its right edge is spoken for.
      // Without the menu it is an ordinary row that opens somebody,
      // and says so.
      hasNestedControls={hasActions}
      hideChevron={hasActions}
      end={
        <>
          {!isInvited && (
            <Badge intent={role ? ROLE_INTENT[role] : 'neutral'}>{role ? ROLE_LABEL[role] : 'Member'}</Badge>
          )}
          {/* Stop propagation so the action menu doesn't double-fire
              with the row's click / keyboard activation. */}
          {hasActions && (
            <Flex onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
              <ActionMenu
                placement="bottom-end"
                trigger={
                  <IconButton
                    aria-label="Member actions"
                    variant="ghost"
                    size="sm"
                    icon={<MoreHorizontal size={14} aria-hidden />}
                    isLoading={isBusy}
                  />
                }
                items={[
                  {
                    icon: <RotateCcw size={13} aria-hidden />,
                    label: 'Resend invite',
                    onClick: onResend,
                  },
                ]}
              />
            </Flex>
          )}
        </>
      }
    />
  )
}
