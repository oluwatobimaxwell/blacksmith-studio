import { HStack, SimpleGrid, VStack } from '@chakra-ui/react'
import { Text, useDisclosure } from '@blacksmith/ui-kit'
import { MachineRows, MachineTiles, type MachineItem, type SandboxEntry } from '@/features/studio/sandboxes'
import type { MachineView } from '../utils'
import { AddMachine } from './add-machine'
import { AddMachineRow } from './add-machine-row'
import { AddSandboxesDialog } from './add-sandboxes-dialog'

export interface SandboxUsage {
  figure: string
  aside: string
  counts: string
  /** Where the limit comes from and what freeing does, once under the machines. */
  note: string
  isFull: boolean
  allowance: number
}

interface Props {
  usage: SandboxUsage
  view: MachineView
  items: MachineItem[]
  freeingId: string | undefined
  onFree: (entry: SandboxEntry) => void
}

/** The workspace's sandboxes as machines, in a grid or a list: each in use, each free, each it may have that this
 *  server holds back, greyed, and one to add more; where the limit comes from said once under them. */
export function SandboxMachines({ usage, view, items, freeingId, onFree }: Props) {
  const more = useDisclosure()
  const machines = { items, freeingId, onFree }
  return (
    <VStack align="stretch" spacing="md">
      <HStack justify="space-between" align="baseline" spacing="md">
        <Text fontSize="14px" color="ink.muted">
          <Text as="span" color="ink" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {usage.figure}
          </Text>
          {' · '}
          {usage.counts}
        </Text>
        <Text fontSize="14px" color={usage.isFull ? 'warning' : 'ink.faint'} whiteSpace="nowrap">
          {usage.aside}
        </Text>
      </HStack>
      {view === 'grid' ? (
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          <MachineTiles {...machines} />
          <AddMachine onClick={more.onOpen} />
        </SimpleGrid>
      ) : (
        <VStack align="stretch" spacing={0}>
          <MachineRows {...machines} />
          <AddMachineRow onClick={more.onOpen} />
        </VStack>
      )}
      <Text fontSize="14px" color="ink.faint">
        {usage.note}
      </Text>
      <AddSandboxesDialog isOpen={more.isOpen} onClose={more.onClose} allowance={usage.allowance} />
    </VStack>
  )
}
