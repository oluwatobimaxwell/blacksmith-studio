import { Box } from '@chakra-ui/react'
import { Divider, Text } from '@blacksmith/ui-kit'
import { FoldingGroup } from '../../folding-group'
import type { ContainerGroup } from '../utils/machine-containers'
import { containerGroupRunning } from '../utils/container-group-running'
import { ContainerRow } from './container-row'

/** The containers of one preview, project or stack on a page: its name and how many there are under a folding heading,
 *  how many run at its end, then every container as a row. */
export function ContainerGroupFold({ group }: { group: ContainerGroup }) {
  const running = containerGroupRunning(group)
  return (
    <FoldingGroup
      label={`${group.name} · ${group.kind}`}
      count={group.containers.length}
      isOnPage
      action={
        <Text
          as="span"
          fontSize="13px"
          color={running.isShort ? 'warning' : 'ink.faint'}
          sx={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {running.text}
        </Text>
      }
    >
      {group.containers.map((container, index) => (
        <Box key={container.id}>
          {index > 0 && <Divider borderColor="border.subtle" />}
          <ContainerRow container={container} isOnPage />
        </Box>
      ))}
    </FoldingGroup>
  )
}
