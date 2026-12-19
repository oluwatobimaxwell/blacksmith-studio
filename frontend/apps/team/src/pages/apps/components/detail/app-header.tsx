import { HStack, VStack } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Badge, Heading, Link, Text } from '@blacksmith/ui-kit'
import type { AppDetail } from '../../utils'
import { AppMark } from '@/shared/components/app-mark'

interface Props {
  app: AppDetail
  /** What can be done to it, on the right. */
  actions?: ReactNode
}

/** The top of an app's page: its logo, name and standing, and who made it and what it is for. */
export function AppHeader({ app, actions }: Props) {
  const { author } = app
  return (
    <HStack align="center" spacing="md">
      <AppMark icon={app.icon} logoUrl={app.logoUrl} label={`${app.name} logo`} size="lg" />
      <VStack align="stretch" spacing="2px" flex={1} minW={0}>
        <HStack spacing="sm" flexWrap="wrap">
          <Heading size="md" fontWeight={600}>
            {app.name}
          </Heading>
          {app.outside.isInDevelopment && <Badge intent="primary">In development</Badge>}
          {app.isSuspended && <Badge intent="warning">Suspended</Badge>}
        </HStack>
        <Text fontSize="13px" color="ink.muted" noOfLines={2}>
          {author.name && (
            <>
              By{' '}
              {author.url ? (
                <Link href={author.url} isExternal>
                  {author.name}
                </Link>
              ) : (
                author.name
              )}
              {' • '}
            </>
          )}
          {app.summary}
        </Text>
      </VStack>
      {actions}
    </HStack>
  )
}
