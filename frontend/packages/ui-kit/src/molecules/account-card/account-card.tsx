import { Avatar } from '../../atoms/avatar'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'

export interface AccountCardProps {
  displayName: string
  email: string
  initials: string
  /** Their photo; the initials show without one. */
  avatarUrl?: string
  /** Optional one-line label rendered below the email — used by the
   *  user app to surface the apprenticeship level ("L2 — Mid"). Org
   *  app omits it. */
  currentLabel?: string
}

/**
 * Avatar + identity card. Lives at the bottom of the dark nav rail
 * as the trigger for the `AccountMenu` popup. Pure visual — no
 * navigation, no menu handling.
 */
export function AccountCard({ displayName, email, initials, avatarUrl, currentLabel }: AccountCardProps) {
  const showEmail = email && email !== displayName
  return (
    <Flex
      w="full"
      display="flex"
      flexDirection="row"
      align="center"
      gap="sm"
      p="md"
      borderRadius="md"
      transition="background 0.18s ease"
      sx={{
        backgroundColor: 'surface.deep',
        '&:hover': {
          backgroundColor: 'surface.hover',
        },
      }}
    >
      <Avatar
        size="sm"
        name={displayName}
        getInitials={() => initials}
        src={avatarUrl || undefined}
        flexShrink={0}
        bg="slate.700"
        color="slate.100"
      />
      <Flex direction="column" align="flex-start" flex={1} minW={0}>
        <Text
          as="span"
          fontSize="13px"
          fontWeight={600}
          color="white"
          noOfLines={1}
          letterSpacing="-0.005em"
          lineHeight="1.3"
        >
          {displayName}
        </Text>
        {showEmail && (
          <Text as="span" fontSize="11px" color="slate.500" noOfLines={1} lineHeight="1.3">
            {email}
          </Text>
        )}
        {currentLabel && (
          <Text
            as="span"
            fontFamily="mono"
            fontSize="10px"
            color="slate.500"
            fontWeight={600}
            letterSpacing="0.12em"
            textTransform="uppercase"
            noOfLines={1}
            lineHeight="1.3"
            mt="sm"
          >
            {currentLabel}
          </Text>
        )}
      </Flex>
    </Flex>
  )
}
