import type { ElementType } from 'react'
import { Avatar } from '../../atoms/avatar'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'

export interface TeamMember {
  id: string
  name: string
  role: string
  /** Destination URL for the row. Required — the row is always a link. */
  href: string
  /** Marks the row as the current page (matching the URL the user is on). */
  isActive?: boolean
  /** Optional avatar image URL. Falls back to a single-letter initial. */
  avatarUrl?: string
  /** Optional single-letter override. Defaults to the first letter of `name`. */
  initial?: string
  /** Short right-aligned status text. e.g. "online", "live", "1:1 Thu". */
  status?: string
  /** Visual emphasis for the status text. `"live"` paints it accent-blue. */
  statusTone?: 'default' | 'live'
}

export interface TeamRosterProps {
  title: string
  members: TeamMember[]
  /**
   * Component used to render each row's link. Defaults to a plain `<a>`,
   * which causes a full page navigation. Pass `Link` from react-router
   * (or a similar component) for client-side routing — the row will pass
   * the member's URL through as `to` instead of `href`.
   */
  linkAs?: ElementType
}

/**
 * Sidebar team list. Renders an eyebrow row (title + count), followed by
 * one row per member: avatar + (name + role) + optional status. Rows are
 * always links — the consumer composes the `href` on each member and
 * marks the active one via `isActive`. Designed to slot into the dark
 * NavRail under the primary nav, separated by a top border.
 */
export function TeamRoster({ title, members, linkAs }: TeamRosterProps) {
  return (
    <Flex as="section" direction="column" gap="2px" pt="md" mt="sm" borderTop="1px solid" borderColor="whiteAlpha.200">
      <Flex justify="space-between" align="center" px="10px" pb="10px" gap="sm">
        <Text variant="eyebrow" fontSize="10px" color="slate.500" letterSpacing="0.08em">
          {title}
        </Text>
        <Text variant="mono" fontSize="10px" color="slate.500" fontWeight="medium">
          {members.length}
        </Text>
      </Flex>
      {members.map((member) => (
        <TeamRosterRow key={member.id} member={member} linkAs={linkAs} />
      ))}
    </Flex>
  )
}

interface TeamRosterRowProps {
  member: TeamMember
  linkAs?: ElementType
}

function TeamRosterRow({ member, linkAs }: TeamRosterRowProps) {
  const initial = (member.initial ?? member.name.trim().charAt(0)).toUpperCase()
  const isActive = !!member.isActive
  const statusColor = member.statusTone === 'live' ? 'artemis.300' : 'slate.500'

  const linkComponent: ElementType = linkAs ?? 'a'
  const linkProps = linkAs == null ? { href: member.href } : { to: member.href }

  return (
    <Flex
      as={linkComponent}
      {...linkProps}
      aria-current={isActive ? 'page' : undefined}
      gap="10px"
      align="center"
      px="10px"
      py="8px"
      borderRadius="md"
      textDecoration="none"
      position="relative"
      color={isActive ? 'white' : 'slate.300'}
      bg={isActive ? 'whiteAlpha.100' : 'transparent'}
      transition="background 0.15s ease, color 0.15s ease"
      _hover={isActive ? undefined : { bg: 'whiteAlpha.50', color: 'white', textDecoration: 'none' }}
      _focusVisible={{
        outline: '2px solid',
        outlineColor: 'artemis.400',
        outlineOffset: '2px',
      }}
      _before={
        isActive
          ? {
              content: '""',
              position: 'absolute',
              left: '-12px',
              top: '50%',
              transform: 'translateY(-50%)',
              width: '3px',
              height: '18px',
              bg: 'artemis.400',
              borderRadius: '0 2px 2px 0',
            }
          : undefined
      }
    >
      <Avatar src={member.avatarUrl} name={initial} size="xs" bg="slate.700" color="slate.100" />
      <Flex direction="column" gap="1px" align="flex-start" flex={1} minW={0}>
        <Text
          variant="body"
          fontSize="12.5px"
          fontWeight={isActive ? 'semibold' : 'medium'}
          color={isActive ? 'white' : 'slate.100'}
          noOfLines={1}
          lineHeight="1.3"
        >
          {member.name}
        </Text>
        <Text
          variant="muted"
          fontSize="10.5px"
          color={isActive ? 'slate.300' : 'slate.500'}
          noOfLines={1}
          lineHeight="1.3"
        >
          {member.role}
        </Text>
      </Flex>
      {member.status && (
        <Flex flexShrink={0}>
          <Text
            variant="mono"
            fontSize="10px"
            fontWeight={member.statusTone === 'live' ? 'semibold' : 'medium'}
            color={statusColor}
          >
            {member.status}
          </Text>
        </Flex>
      )}
    </Flex>
  )
}
