import type { ComponentType } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Avatar } from '../../atoms/avatar'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'

export interface MenuIdentityHeaderProps {
  displayName: string
  email: string
  initials: string
  /** Their photo; the initials show without one. */
  avatarUrl?: string
  /** Optional pill label below the identity row (e.g., "L3 — Mid",
   *  "Owner"). */
  currentLabel?: string
  /** Optional CTA link rendered to the right of `currentLabel`. */
  ctaHref?: string
  /** Label for the CTA link. Defaults to "View". */
  ctaLabel?: string
  /** Component used to render the CTA link. Defaults to a plain
   *  `<a>` — pass `Link` from react-router-dom for client-side
   *  routing. */
  ctaAs?: ComponentType<{ to: string; [key: string]: unknown }>
}

/**
 * Header of the account-menu popup — avatar + name + email + an
 * optional label/CTA pill. Pure visual; no navigation, no menu
 * mechanics.
 */
export function MenuIdentityHeader({
  displayName,
  email,
  initials,
  avatarUrl,
  currentLabel,
  ctaHref,
  ctaLabel = 'View',
  ctaAs,
}: MenuIdentityHeaderProps) {
  const showEmail = email && email !== displayName

  return (
    <Flex direction="column" gap="md" px="md" pt="md" pb="md">
      <Flex align="center" gap="md">
        <Avatar size="md" name={displayName} getInitials={() => initials} src={avatarUrl || undefined} flexShrink={0} />
        <Flex direction="column" flex={1} minW={0} gap="xs">
          <Text
            as="span"
            fontSize="14px"
            fontWeight={600}
            color="ink"
            noOfLines={1}
            letterSpacing="-0.005em"
            lineHeight="1.25"
          >
            {displayName}
          </Text>
          {showEmail && (
            <Text as="span" fontSize="11.5px" color="ink.faint" noOfLines={1} lineHeight="1.25">
              {email}
            </Text>
          )}
        </Flex>
      </Flex>

      {currentLabel && (
        <Flex align="center" justify="space-between" gap="sm" px="sm" py="xs" borderRadius="sm" bg="surface.canvas">
          <Text
            as="span"
            fontFamily="mono"
            fontSize="10px"
            fontWeight={700}
            letterSpacing="0.12em"
            textTransform="uppercase"
            color="ink.muted"
          >
            {currentLabel}
          </Text>
          {ctaHref && ctaAs && (
            <Flex
              as={ctaAs}
              to={ctaHref}
              align="center"
              gap="xs"
              color="ink.muted"
              transition="color 0.12s ease"
              _hover={{ color: 'ink' }}
              _focusVisible={{
                outline: 'none',
                boxShadow: 'ring',
                borderRadius: 'xs',
              }}
            >
              <Text
                as="span"
                fontFamily="mono"
                fontSize="10px"
                fontWeight={600}
                letterSpacing="0.12em"
                textTransform="uppercase"
              >
                {ctaLabel}
              </Text>
              <ArrowUpRight size={11} aria-hidden />
            </Flex>
          )}
        </Flex>
      )}
    </Flex>
  )
}
