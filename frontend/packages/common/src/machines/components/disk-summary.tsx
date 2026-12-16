import { RefreshCw } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import type { Machine, MachineDisk } from '@blacksmith/api'
import { Alert, Button, Flex, formatBytes, Text } from '@blacksmith/ui-kit'
import { machineMeters } from '../utils/machine-copy'
import { diskStatusLine, freedLine } from '../utils/disk-copy'
import { reclaimableBytes } from '../utils/disk-choices'
import { MachineMeters } from './machine-meters'

interface Props {
  machine: Machine
  disk: MachineDisk
  canLook: boolean
  onLook: () => void
}

/** Over the disk's tables: how full it is, how much could be freed, when it was last looked at, and how the last
 *  cleanup went or why the last ask did not. */
export function DiskSummary({ machine, disk, canLook, onLook }: Props) {
  const meter = machineMeters(machine).filter((each) => each.label === 'Disk')
  const reclaimable = disk.survey ? reclaimableBytes(disk.survey) : 0
  return (
    <VStack align="stretch" spacing="md">
      <Flex align="flex-start" justify="space-between" gap="md" wrap="wrap">
        <VStack align="flex-start" spacing="2px">
          <Text
            fontSize="20px"
            fontWeight={600}
            color="ink"
            letterSpacing="-0.01em"
            sx={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {reclaimable ? `${formatBytes(reclaimable)} could be freed` : 'Nothing to free'}
          </Text>
          <Text fontSize="12.5px" color="ink.muted">
            {diskStatusLine(disk.working ?? '', disk.surveyed_at)}
          </Text>
        </VStack>
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<RefreshCw size={14} aria-hidden />}
          onClick={onLook}
          isDisabled={!canLook}
        >
          Look again
        </Button>
      </Flex>
      <MachineMeters meters={meter} />
      {disk.error && <Alert intent="warning">{disk.error}</Alert>}
      {disk.result && disk.cleaned_at && <Alert intent="success">{freedLine(disk.result, disk.cleaned_at)}</Alert>}
    </VStack>
  )
}
