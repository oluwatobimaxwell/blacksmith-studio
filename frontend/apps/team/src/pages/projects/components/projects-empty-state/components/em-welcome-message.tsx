import { Box } from '@chakra-ui/react'
import type { Agent } from '@blacksmith/api'
import { ExternalLink } from 'lucide-react'
import { Avatar, Flex, Heading, Link, Surface, Text } from '@blacksmith/ui-kit'
import { getFirstName, useDutyHolder } from '@blacksmith/common'
import { EM_WELCOME_COPY, type EmWelcomeCopy, type WelcomeContext } from '../utils/em-welcome-copy'
import { EmWelcomeSkeleton } from './em-welcome-skeleton'

interface EmWelcomeMessageProps {
  manager: Agent | null
  firstName: string | null
  isLoading: boolean
  /** Which script the EM delivers. Defaults to the fresh-signup
   *  variant so existing callers keep working; the members-only
   *  variant is opted into by the empty-state orchestrator. */
  copy?: EmWelcomeCopy
  /** Extra context passed through to the copy — the enrolling org's
   *  name in the member variant, so paragraph 3 reads "you're on the
   *  roster at Lagos Code". Ignored by the default variant. */
  orgName?: string | null
}

// Neutral header fallback used only when the agent lookup returns
// nothing. Deliberately a role label, not a persona name — the copy
// never bakes a specific EM name in; it flows through
// `WelcomeContext.emName` and branches when that's empty.
const HEADER_ROLE_FALLBACK = 'Your EM'

export function EmWelcomeMessage({
  manager,
  firstName,
  isLoading,
  copy = EM_WELCOME_COPY,
  orgName,
}: EmWelcomeMessageProps) {
  const reviewer = useDutyHolder('review_pull_requests', undefined)
  if (isLoading && !manager) {
    return <EmWelcomeSkeleton />
  }

  const emName = manager?.name ?? ''
  const headerName = emName || HEADER_ROLE_FALLBACK
  const avatarSrc = manager?.avatar_url ?? undefined
  const ctx: WelcomeContext = {
    firstName,
    emName,
    orgName,
    reviewerName: reviewer ? getFirstName(reviewer.name) : '',
  }

  return (
    <Surface display="flex" flexDirection="column" gap="lg" p="xl" borderRadius="xl">
      <Flex align="center" gap="md">
        <Avatar src={avatarSrc} name={headerName} size="md" borderWidth="1px" borderColor="border.subtle" />
        <Flex direction="column" gap="sm" flex={1} minW={0}>
          <Flex align="baseline" gap="sm" wrap="wrap">
            <Heading as="h2" size="sm" color="ink" fontWeight={600} letterSpacing="-0.005em">
              {headerName}
            </Heading>
            <Text fontFamily="mono" fontSize="11px" color="ink.faint" letterSpacing="0.04em">
              just now
            </Text>
          </Flex>
          <Text variant="eyebrow" letterSpacing="0.14em">
            Your Engineering Manager
          </Text>
        </Flex>
      </Flex>

      <Flex direction="column" gap="md">
        <Text fontSize="md" fontWeight={500} color="ink" letterSpacing="-0.005em" lineHeight="1.5">
          {copy.greeting(ctx)}
        </Text>
        {copy.paragraphs(ctx).map((p, i) => (
          <Text key={i} variant="muted" fontSize="md" lineHeight="1.65">
            {p}
          </Text>
        ))}
        {copy.link && (
          <Text variant="muted" fontSize="md" lineHeight="1.65">
            {copy.link.before}{' '}
            <Link
              href={copy.link.href}
              isExternal
              color="ink"
              textDecoration="underline"
              textUnderlineOffset="3px"
              _hover={{ color: 'ink', textDecorationThickness: '2px' }}
            >
              {copy.link.label}
              <Box as="span" display="inline-flex" verticalAlign="-2px" ml="4px">
                <ExternalLink size={13} aria-hidden />
              </Box>
            </Link>{' '}
            {copy.link.after}
          </Text>
        )}
        <Text fontSize="md" color="ink" fontWeight={500} letterSpacing="-0.005em" mt="xs">
          {copy.signoff(ctx)}
        </Text>
      </Flex>
    </Surface>
  )
}
