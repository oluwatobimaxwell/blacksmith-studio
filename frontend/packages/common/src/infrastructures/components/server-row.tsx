import { Server } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { IconTile, LiveDot, RecordRow, Text } from '@blacksmith/ui-kit'
import { SERVER_DOT } from '../../environments/tabs/server/utils/server-dot'
import { MachineMeters } from '../../machines/components/machine-meters'
import { nodeRoleLabel } from '../../machines/utils/node-role'
import type { ServerTile } from '../utils/server-tiles'
import { serverTint } from '../utils/server-tint'

interface Props {
  tile: ServerTile
  mainId: string | null
  /** Opening it, for those who see it in full. */
  onOpen?: () => void
}

/** One server as a row of a page's list: its icon tinted by how it is, its name, how it is and the part it plays, its
 *  address, or why it could not join, in a grey line, and how busy it is at the end; it opens to what runs on it. */
export function ServerRow({ tile, mainId, onOpen }: Props) {
  const { node } = tile
  const isMain = node.id === mainId
  return (
    <RecordRow
      isOnPage
      onClick={onOpen}
      aria-label={onOpen ? `${node.name}: open it` : undefined}
      start={<IconTile icon={Server} color={serverTint(node.state)} size="sm" />}
      title={node.name}
      titleAfter={
        <>
          <LiveDot intent={SERVER_DOT[node.state] ?? 'pending'} size="sm" />
          <Text as="span" fontSize="13px" color={isMain ? 'accent.text' : 'ink.faint'}>
            {nodeRoleLabel(node, mainId)}
          </Text>
        </>
      }
      subtitle={
        node.swarm_error ? (
          <Text as="span" color="danger" fontSize="inherit">
            {node.swarm_error}
          </Text>
        ) : (
          tile.line
        )
      }
      end={
        <Box display={{ base: 'none', md: 'block' }} w="300px">
          <MachineMeters meters={tile.meters} isCompact />
        </Box>
      }
    />
  )
}
