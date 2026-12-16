import { Alert, Avatar, Badge, Card, Flex, IconButton, Skeleton, Text } from '@blacksmith/ui-kit'
import type { ReactNode } from 'react'
import { UserMinus } from 'lucide-react'
import type { ProjectMembership } from '@blacksmith/api'

export interface RosterListProps {
  members: ProjectMembership[]
  isLoading?: boolean
  errorMessage?: string | null
  /** Renders the remove affordance on non-owner rows. */
  canManage?: boolean
  onRemove?: (membershipId: string) => void
  /** What a member does, in place of the plain label: a control to change it, say. */
  renderDiscipline?: (member: ProjectMembership) => ReactNode
}

/**
 * The project roster — one card per active member with what they do
 * on it, owner/onboarding badges, and (for managers) a remove
 * action. Purely presentational; callers own the data and the
 * mutations.
 */
export function RosterList({
  members,
  isLoading,
  errorMessage,
  canManage,
  onRemove,
  renderDiscipline,
}: RosterListProps) {
  if (errorMessage) {
    return (
      <Alert intent="danger" title="Couldn't load the roster">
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
      {members.map((m) => (
        <Card key={m.id} p="sm">
          <Flex align="center" gap="md">
            <Avatar name={m.user.name} src={m.user.avatar_url ?? undefined} size="sm" />
            <Flex direction="column" flex="1" minW={0}>
              <Text fontWeight={500} noOfLines={1}>
                {m.user.name}
              </Text>
              <Text variant="muted" fontSize="sm" noOfLines={1}>
                {m.email}
              </Text>
              {renderDiscipline ? (
                renderDiscipline(m)
              ) : (
                <Text variant="muted" fontSize="xs">
                  {m.discipline_label || '—'}
                </Text>
              )}
            </Flex>
            {m.is_owner && <Badge intent="primary">Owner</Badge>}
            {!m.onboarding_completed_at && !m.is_owner && <Badge intent="warning">Onboarding</Badge>}
            {canManage && !m.is_owner && onRemove && (
              <IconButton
                aria-label={`Remove ${m.user.name}`}
                icon={<UserMinus size={14} />}
                variant="subtle"
                size="sm"
                onClick={() => onRemove(m.id)}
              />
            )}
          </Flex>
        </Card>
      ))}
    </Flex>
  )
}
