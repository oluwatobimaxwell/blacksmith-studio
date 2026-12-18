import { HStack, VStack, Wrap } from '@chakra-ui/react'
import { Badge, Heading, Link, Text } from '@blacksmith/ui-kit'
import type { ReactNode } from 'react'
import type { AppDetail } from '../../utils'
import { AppMark } from '../shared/app-mark'

interface Props {
  app: AppDetail
  /** What can be done to it, on the right. */
  actions?: ReactNode
}

/** The top of an app's page: its logo, name and standing, what it is for, and who made it, which version, when. */
export function AppHero({ app, actions }: Props) {
  return (
    <HStack align="flex-start" spacing="lg" flexWrap={{ base: 'wrap', md: 'nowrap' }}>
      <AppMark icon={app.icon} logoUrl={app.logoUrl} label={`${app.name} logo`} size="lg" />
      <VStack align="stretch" spacing="xs" flex={1} minW={0}>
        <HStack spacing="sm" flexWrap="wrap">
          <Heading size="lg">{app.name}</Heading>
          {!app.isReviewed && <Badge intent="neutral">Not reviewed</Badge>}
          {app.workspace.isSuspended && <Badge intent="warning">Suspended</Badge>}
        </HStack>
        <Text variant="lede" maxW="620px">
          {app.summary}
        </Text>
        <Wrap spacingX="md" spacingY="xs" pt="xs" fontSize="13px" color="ink.muted">
          {app.author.name && (
            <HStack spacing="xs">
              {app.author.logoUrl && <AppMark icon={null} logoUrl={app.author.logoUrl} size="sm" />}
              <Text as="span" fontSize="13px" color="ink.muted">
                by{' '}
                {app.author.url ? (
                  <Link href={app.author.url} isExternal>
                    {app.author.name}
                  </Link>
                ) : (
                  app.author.name
                )}
              </Text>
            </HStack>
          )}
          {app.byline.map((line) => (
            <Text key={line} as="span" fontSize="13px" color="ink.muted">
              {line}
            </Text>
          ))}
        </Wrap>
      </VStack>
      {actions}
    </HStack>
  )
}
