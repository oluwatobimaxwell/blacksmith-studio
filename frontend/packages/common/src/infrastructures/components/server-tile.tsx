import { Server } from 'lucide-react'
import { HStack, VStack } from '@chakra-ui/react'
import { Badge, Flex, IconTile, LiveDot, Text } from '@blacksmith/ui-kit'
import { TileButton } from '../../environments/components/tile-button'
import { SERVER_DOT } from '../../environments/tabs/server/utils/server-dot'
import { MachineMeters } from '../../machines/components/machine-meters'
import { nodeRoleLabel } from '../../machines/utils/node-role'
import type { ServerTile as ServerTileModel } from '../utils/server-tiles'
import { serverTint } from '../utils/server-tint'

interface Props {
  tile: ServerTileModel
  mainId: string | null
  /** Opening it, for those who see it in full. */
  onOpen?: () => void
}

/** One server as a card: its icon tinted by how it is and the part it plays, its name and address, how busy it is,
 *  and why it could not join, if it could not; it opens to what runs on it. */
export function ServerTile({ tile, mainId, onOpen }: Props) {
  const { node } = tile
  const isMain = node.id === mainId
  return (
    <TileButton
      aria-label={onOpen ? `${node.name}: open it` : undefined}
      onOpen={onOpen}
      borderColor={isMain ? 'accent.line' : undefined}
    >
      <Flex align="flex-start" justify="space-between" gap="sm">
        <IconTile icon={Server} color={serverTint(node.state)} />
        <Badge intent={isMain ? 'primary' : 'neutral'} flexShrink={0}>
          {nodeRoleLabel(node, mainId)}
        </Badge>
      </Flex>
      <VStack align="stretch" spacing="2px" pt="xs" minW={0}>
        <HStack spacing="6px" minW={0}>
          <Text fontSize="15px" fontWeight={600} color="ink" noOfLines={1}>
            {node.name}
          </Text>
          <LiveDot intent={SERVER_DOT[node.state] ?? 'pending'} size="sm" />
        </HStack>
        <Text
          fontSize="12.5px"
          color="ink.muted"
          fontFamily={node.state === 'online' ? 'mono' : undefined}
          noOfLines={1}
        >
          {tile.line}
        </Text>
      </VStack>
      <MachineMeters meters={tile.meters} isCompact />
      {node.swarm_error && (
        <Text fontSize="12px" color="danger">
          {node.swarm_error}
        </Text>
      )}
    </TileButton>
  )
}
