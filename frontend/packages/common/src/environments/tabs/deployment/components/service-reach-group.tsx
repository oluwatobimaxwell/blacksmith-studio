import { SimpleGrid, VStack, HStack } from '@chakra-ui/react'
import type { RuntimeContainer } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import type { ServiceNetwork } from '../utils/service-network'
import { ServiceTile } from './service-tile'

interface Props {
  title: string
  /** Who reaches these services, in a line. */
  line: string
  containers: RuntimeContainer[]
  networks: Map<string, ServiceNetwork>
  isReachedFromOutside: boolean
  /** Their server is offline. */
  isStale: boolean
  onOpen: (container: RuntimeContainer) => void
}

/** The services reached one way, as cards under a heading that says which, how many, and who reaches them. */
export function ServiceReachGroup({ title, line, containers, networks, isReachedFromOutside, isStale, onOpen }: Props) {
  if (containers.length === 0) return null
  return (
    <VStack align="stretch" spacing="sm">
      <HStack spacing="sm" minW={0}>
        <Text variant="eyebrow">{`${title} · ${containers.length}`}</Text>
        <Text fontSize="12px" color="ink.faint" noOfLines={1}>
          {line}
        </Text>
      </HStack>
      <SimpleGrid columns={{ base: 1, md: 2 }} spacing="sm">
        {containers.map((container) => {
          const network = networks.get(container.name)
          return network ? (
            <ServiceTile
              key={container.name}
              container={container}
              network={network}
              isReachedFromOutside={isReachedFromOutside}
              isStale={isStale}
              onOpen={() => onOpen(container)}
            />
          ) : null
        })}
      </SimpleGrid>
    </VStack>
  )
}
