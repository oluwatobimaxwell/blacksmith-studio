import { SimpleGrid, VStack } from '@chakra-ui/react'
import { MoveLineText } from '../../environments/tabs/server/components/move-line-text'
import type { EnvironmentServersModel } from '../hooks/use-environment-servers'
import { ServerTile } from './server-tile'

/** The environment's servers, a card each that opens to what runs on it; under them how a move to another main
 *  stands. */
export function ServersGrid({ servers }: { servers: EnvironmentServersModel }) {
  return (
    <VStack align="stretch" spacing="sm">
      <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing="md">
        {servers.tiles.map((tile) => (
          <ServerTile
            key={tile.node.id}
            tile={tile}
            mainId={servers.mainId}
            onOpen={tile.machine ? () => servers.open(tile.node) : undefined}
          />
        ))}
      </SimpleGrid>
      <MoveLineText line={servers.handoverLine} />
    </VStack>
  )
}
