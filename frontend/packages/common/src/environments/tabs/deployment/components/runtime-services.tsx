import { ScrollText } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import type { RuntimeContainer } from '@blacksmith/api'
import { Button, Flex, Surface, Text } from '@blacksmith/ui-kit'
import type { ServiceNetwork } from '../utils/service-network'
import { ServerOfflineNotice } from './server-offline-notice'
import { ServiceReachGroup } from './service-reach-group'

interface Props {
  outside: RuntimeContainer[]
  inside: RuntimeContainer[]
  networks: Map<string, ServiceNetwork>
  onOpen: (container: RuntimeContainer) => void
  /** Every service's logs together. */
  onOpenAll: () => void
  /** Their server is offline: they are only as it last reported, at `reportedAt`. */
  isStale: boolean
  reportedAt: string | null
}

/** Each service the deploy runs, as its server last reported it: those reached from outside, then those only its
 *  other services reach, each a card opening to its logs, and every service's logs together. */
export function RuntimeServices({ outside, inside, networks, onOpen, onOpenAll, isStale, reportedAt }: Props) {
  const isEmpty = outside.length === 0 && inside.length === 0
  return (
    <VStack align="stretch" spacing="md">
      <Flex align="center" justify="space-between" gap="md">
        <VStack align="stretch" spacing="2px" minW={0}>
          <Text fontSize="15px" fontWeight={600} color="ink">
            Services
          </Text>
          <Text fontSize="12.5px" color="ink.muted">
            Open one for where it is reached and its logs.
          </Text>
        </VStack>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<ScrollText size={13} aria-hidden />}
          onClick={onOpenAll}
          isDisabled={isEmpty}
          flexShrink={0}
        >
          All logs
        </Button>
      </Flex>
      {isStale && <ServerOfflineNotice reportedAt={reportedAt} />}
      {isEmpty ? (
        <Surface p="lg">
          <Text fontSize="13px" color="ink.muted">
            The server has not said which containers it runs yet.
          </Text>
        </Surface>
      ) : (
        <>
          <ServiceReachGroup
            title="Public"
            line="Reached from the web at an address of their own."
            containers={outside}
            networks={networks}
            isReachedFromOutside
            isStale={isStale}
            onOpen={onOpen}
          />
          <ServiceReachGroup
            title="Internal only"
            line="Not reached from the web directly."
            containers={inside}
            networks={networks}
            isReachedFromOutside={false}
            isStale={isStale}
            onOpen={onOpen}
          />
        </>
      )}
    </VStack>
  )
}
