import { ChevronRight } from 'lucide-react'
import { Box, Flex, HStack } from '@chakra-ui/react'
import { Avatar, Card, Heading, Text } from '@blacksmith/ui-kit'

export interface AgentIntroProps {
  name: string
  role: string
  avatarUrl?: string | null
  /** Sub-team label rendered as the small-caps eyebrow above the name. */
  teamLabel?: string | null
  pronouns?: string | null
  /** First-person line in the agent's own voice. */
  intro?: string | null
  /** Opening prompts. The set differs by surface: in-app they orient a
   *  new apprentice to the agent's role; on the marketing site they ask
   *  what the visitor wants to build. */
  starters: readonly string[]
  onStart: (starter: string) => void
  isDisabled?: boolean
  /** Vertical density. `'md'` (default) is the in-app reading, where
   *  the panel owns a full column. `'sm'` tightens the portrait and
   *  spacing for hosts that have to fit it inside a viewport alongside
   *  other content, like the marketing hero. */
  size?: 'md' | 'sm'
}

const DENSITY = {
  md: { avatar: '2xl', outerGap: 'xl', padY: 'xl', blockGap: 'lg' },
  sm: { avatar: 'xl', outerGap: 'lg', padY: 'lg', blockGap: 'md' },
} as const

/**
 * First-meeting introduction to an agent — portrait with a soft accent
 * halo, team eyebrow, name, role + pronouns, a blockquote-style intro,
 * and a "Start the conversation" stack of hairline-separated prompts.
 *
 * Purely presentational and deliberately takes primitives rather than an
 * API `Agent`: the app resolves those fields from the backend while the
 * marketing site builds them from static team data, and the two shapes
 * don't match. Sending is the caller's job via `onStart`.
 */
export function AgentIntro({
  name,
  role,
  avatarUrl,
  teamLabel,
  pronouns,
  intro,
  starters,
  onStart,
  isDisabled = false,
  size = 'md',
}: AgentIntroProps) {
  const density = DENSITY[size]
  return (
    <Flex
      direction="column"
      align="center"
      gap={density.outerGap}
      maxW="480px"
      mx="auto"
      px="lg"
      py={density.padY}
      textAlign="center"
    >
      <Flex direction="column" align="center" gap={density.blockGap}>
        <Portrait name={name} avatarUrl={avatarUrl} avatarSize={density.avatar} />

        <Flex direction="column" align="center" gap="sm">
          {teamLabel && (
            <Text
              as="span"
              fontSize="10px"
              color="accent"
              letterSpacing="0.18em"
              textTransform="uppercase"
              fontWeight="semibold"
            >
              {teamLabel}
            </Text>
          )}
          <Heading size="lg" letterSpacing="-0.02em" lineHeight="1.1">
            {name}
          </Heading>
          {(role || pronouns) && (
            <HStack spacing="xs" align="center" color="ink.muted" fontSize="13px">
              {role && <Text as="span">{role}</Text>}
              {pronouns && (
                <>
                  {role && (
                    <Text as="span" color="ink.faint" fontSize="11px">
                      ·
                    </Text>
                  )}
                  <Text as="span" variant="mono" fontSize="11px" color="ink.faint" letterSpacing="0.02em">
                    {pronouns}
                  </Text>
                </>
              )}
            </HStack>
          )}
        </Flex>

        {intro && (
          <Flex direction="column" align="center" gap="sm">
            <Box w="24px" h="2px" bg="accent" borderRadius="full" />
            <Text fontSize="13px" color="ink.body" lineHeight="1.7" fontStyle="italic" maxW="360px">
              {intro}
            </Text>
          </Flex>
        )}
      </Flex>

      <Starters starters={starters} onStart={onStart} isDisabled={isDisabled} />
    </Flex>
  )
}

function Portrait({ name, avatarUrl, avatarSize }: { name: string; avatarUrl?: string | null; avatarSize: string }) {
  return (
    <Box position="relative" w="fit-content">
      {/* Soft accent halo behind the portrait — adds presence
          without competing with the photo itself. */}
      <Box
        position="absolute"
        inset="-8px"
        borderRadius="full"
        bg="accent.soft"
        opacity={0.55}
        filter="blur(14px)"
        pointerEvents="none"
      />
      <Avatar
        src={avatarUrl ?? undefined}
        name={name}
        size={avatarSize}
        position="relative"
        boxShadow="0 0 0 1px var(--chakra-colors-border-subtle), var(--chakra-shadows-lg)"
      />
    </Box>
  )
}

interface StartersProps {
  starters: readonly string[]
  onStart: (starter: string) => void
  isDisabled: boolean
}

function Starters({ starters, onStart, isDisabled }: StartersProps) {
  return (
    <Flex direction="column" gap="sm" w="full">
      <Text
        as="span"
        color="ink.faint"
        letterSpacing="0.22em"
        textTransform="uppercase"
        fontSize="10px"
        fontWeight="semibold"
      >
        Start the conversation
      </Text>
      <Card variant="outline" bg="surface.raised" overflow="hidden" p="0">
        {starters.map((starter, i) => (
          <Box key={starter}>
            {i > 0 && <Box h="1px" bg="border.subtle" opacity={0.8} mx="md" />}
            <StarterRow label={starter} disabled={isDisabled} onClick={() => onStart(starter)} />
          </Box>
        ))}
      </Card>
    </Flex>
  )
}

interface StarterRowProps {
  label: string
  disabled: boolean
  onClick: () => void
}

function StarterRow({ label, disabled, onClick }: StarterRowProps) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={onClick}
      disabled={disabled}
      w="full"
      align="center"
      justify="space-between"
      gap="sm"
      px="md"
      py="sm"
      bg="transparent"
      textAlign="left"
      cursor={disabled ? 'not-allowed' : 'pointer'}
      opacity={disabled ? 0.55 : 1}
      transition="background 0.15s ease"
      _hover={disabled ? undefined : { bg: 'accent.soft' }}
      _focusVisible={{
        outline: '2px solid',
        outlineColor: 'accent',
        outlineOffset: '-2px',
      }}
    >
      <Text fontSize="13px" color="ink" fontWeight="medium" flex={1} minW={0}>
        {label}
      </Text>
      <Box color="ink.faint" flexShrink={0}>
        <ChevronRight size={14} aria-hidden />
      </Box>
    </Flex>
  )
}
