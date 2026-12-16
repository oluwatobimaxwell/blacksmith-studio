import { Globe, Lock } from 'lucide-react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import type { RuntimeContainer } from '@blacksmith/api'
import { Flex, IconTile, LiveDot, Text } from '@blacksmith/ui-kit'
import { TileButton } from '../../../components/tile-button'
import { containerStatus, serviceCardStatus } from '../utils/container-status'
import type { ServiceNetwork } from '../utils/service-network'
import { reachLine } from '../utils/service-reach'
import { serviceKind } from '../utils/service-kind'

interface Props {
  container: RuntimeContainer
  network: ServiceNetwork
  isReachedFromOutside: boolean
  /** Its server is offline, so how it is is only as it last reported. */
  isStale?: boolean
  onOpen: () => void
}

/** One service as a card: what kind it is, its name and how it is, where it is reached, and for how long it has run; it opens to
 *  its details and logs. */
export function ServiceTile({ container, network, isReachedFromOutside, isStale = false, onOpen }: Props) {
  const ReachIcon = isReachedFromOutside ? Globe : Lock
  const status = containerStatus(container)
  const shown = serviceCardStatus(container, isStale)
  const name = container.service || container.name
  const kind = serviceKind(container)
  return (
    <TileButton
      role="group"
      aria-label={`${name}, ${status.label.toLowerCase()}: open its details and logs`}
      onOpen={onOpen}
    >
      <Flex align="center" justify="space-between" gap="sm" minW={0}>
        <HStack spacing="sm" minW={0}>
          <IconTile icon={kind.icon} color={kind.color} size="sm" title={kind.label} />
          <VStack align="stretch" spacing="0" minW={0}>
            <HStack spacing="6px" minW={0}>
              <Text fontSize="14px" fontWeight={600} color="ink" noOfLines={1}>
                {name}
              </Text>
              {!isStale && <LiveDot intent={status.dot} size="sm" />}
            </HStack>
            <Text fontSize="11px" color="ink.faint">
              {kind.label}
            </Text>
          </VStack>
        </HStack>
        <VStack align="flex-end" spacing="0" flexShrink={0}>
          <Text
            as="span"
            fontSize="12px"
            color={isStale ? 'ink.faint' : status.dot === 'danger' ? 'danger' : 'ink.muted'}
          >
            {shown.label}
          </Text>
          <Text as="span" fontSize="11px" color="ink.faint">
            {shown.detail}
          </Text>
        </VStack>
      </Flex>
      <HStack spacing="6px" color="ink.faint" minW={0}>
        <Box flexShrink={0}>
          <ReachIcon size={12} aria-hidden />
        </Box>
        <Text
          fontFamily="mono"
          fontSize="11.5px"
          color="ink.muted"
          noOfLines={1}
          title={reachLine(network, container.service)}
        >
          {reachLine(network, container.service)}
        </Text>
      </HStack>
    </TileButton>
  )
}
