import { Alert, Avatar, Badge, Card, Flex, IconButton, Skeleton, Text, Tooltip } from '@blacksmith/ui-kit'
import { RotateCcw, UserMinus } from 'lucide-react'
import type { Enrollment } from '@blacksmith/api'

export interface OrgMemberListProps {
  members: Enrollment[]
  isLoading?: boolean
  errorMessage?: string | null
  /** Renders revoke (and resend for pending invites) actions. */
  canManage?: boolean
  onRevoke?: (enrollment: Enrollment) => void
  onResend?: (enrollment: Enrollment) => void
}

/**
 * The organisation's member roster — active members and pending
 * invites with their status. Presentational; callers own the
 * enrollment queries and mutations.
 */
export function OrgMemberList({ members, isLoading, errorMessage, canManage, onRevoke, onResend }: OrgMemberListProps) {
  if (errorMessage) {
    return (
      <Alert intent="danger" title="Couldn't load members">
        {errorMessage}
      </Alert>
    )
  }
  if (isLoading) {
    return (
      <Flex direction="column" gap="sm">
        <Skeleton height="56px" borderRadius="lg" />
        <Skeleton height="56px" borderRadius="lg" />
      </Flex>
    )
  }
  return (
    <Flex direction="column" gap="sm">
      {members.map((m) => {
        const isInvited = m.status === 'invited'
        const email = m.user_email || m.invited_email
        const name = email.split('@')[0]
        return (
          <Card key={m.id} p="sm">
            <Flex align="center" gap="md">
              <Avatar name={name} src={m.user_avatar_url || undefined} size="sm" />
              <Flex direction="column" flex="1" minW={0}>
                <Text fontWeight={500} noOfLines={1}>
                  {name}
                </Text>
                <Text variant="muted" fontSize="sm" noOfLines={1}>
                  {email}
                </Text>
              </Flex>
              <Badge intent={isInvited ? 'warning' : 'success'}>{isInvited ? 'Invited' : 'Active'}</Badge>
              {canManage && isInvited && onResend && (
                <Tooltip label="Resend invite">
                  <IconButton
                    aria-label={`Resend invite to ${email}`}
                    icon={<RotateCcw size={14} />}
                    variant="subtle"
                    size="sm"
                    onClick={() => onResend(m)}
                  />
                </Tooltip>
              )}
              {canManage && onRevoke && (
                <IconButton
                  aria-label={isInvited ? `Revoke invite for ${email}` : `Remove ${email}`}
                  icon={<UserMinus size={14} />}
                  variant="subtle"
                  size="sm"
                  onClick={() => onRevoke(m)}
                />
              )}
            </Flex>
          </Card>
        )
      })}
    </Flex>
  )
}
