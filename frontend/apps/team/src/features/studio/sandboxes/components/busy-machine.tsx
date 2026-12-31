import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { SandboxEntry } from '../utils'
import { MachineMark } from './machine-mark'
import { MachineFrame } from './machine-frame'
import { SandboxFreeAction } from './sandbox-free-action'

interface Props {
  entry: SandboxEntry
  isFreeing: boolean
  onFree: (entry: SandboxEntry) => void
}

/** A sandbox in use, as a machine: what it runs for on its screen, with a dot for what it is doing, then its title,
 *  one grey line saying the rest, and freeing it. */
export function BusyMachine({ entry, isFreeing, onFree }: Props) {
  return (
    <MachineFrame
      screen={
        <Box
          boxSize="36px"
          borderRadius="md"
          bg="surface.raised"
          border="1px solid"
          borderColor="border"
          color="ink.muted"
          display="grid"
          placeItems="center"
        >
          <MachineMark sandbox={entry.sandbox} size={16} />
        </Box>
      }
    >
      <Text fontSize="14px" fontWeight={500} color="ink" noOfLines={1} title={entry.title}>
        {entry.title}
      </Text>
      <Text fontSize="14px" color="ink.muted" noOfLines={2} flex={1}>
        {entry.line}
      </Text>
      <Box pt="sm">
        <SandboxFreeAction entry={entry} isFreeing={isFreeing} onFree={onFree} />
      </Box>
    </MachineFrame>
  )
}
