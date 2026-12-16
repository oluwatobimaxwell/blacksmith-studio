import type { DiskVolume } from '@blacksmith/api'
import { Badge, DataTable, Flex, formatBytes, Text, type DataTableColumn } from '@blacksmith/ui-kit'
import { formatDayDate } from '../../utils/format-day-date'
import { volumeOwner } from '../utils/disk-choices'
import type { MachineDiskTab } from '../hooks/use-machine-disk-tab'
import { RowCheckbox } from './row-checkbox'

/** Each volume no container uses, largest first, a row each to delete or keep: its name with whose it was under it,
 *  when it was made, and its size. Nothing is ticked to start with, as a deleted volume's data is gone. */
export function DiskVolumesTable({ volumes, tab }: { volumes: DiskVolume[]; tab: MachineDiskTab }) {
  const isPicked = (volume: DiskVolume) => tab.choices.volumes.includes(volume.name)
  const columns: DataTableColumn<DiskVolume>[] = [
    {
      id: 'pick',
      header: '',
      width: '40px',
      cell: (volume) => (
        <RowCheckbox
          label={`Delete ${volume.name}`}
          isChecked={isPicked(volume)}
          isDisabled={tab.isWorking}
          onToggle={() => tab.toggleVolume(volume.name)}
        />
      ),
    },
    {
      id: 'volume',
      header: 'Volume',
      tdProps: { whiteSpace: 'normal', maxW: 0, w: '100%' },
      cell: (volume) => (
        <Flex direction="column" gap="2px" minW={0}>
          <Text fontFamily="mono" fontSize="12.5px" color="ink" noOfLines={1} title={volume.name} wordBreak="break-all">
            {volume.name}
          </Text>
          <Flex align="center" gap="xs" minW={0}>
            <Text fontSize="12px" color="ink.muted" noOfLines={1}>
              {volumeOwner(volume)}
            </Text>
            {volume.is_taken_down && <Badge intent="neutral">Taken down</Badge>}
          </Flex>
        </Flex>
      ),
    },
    {
      id: 'made',
      header: 'Made',
      tdProps: { whiteSpace: 'nowrap' },
      cell: (volume) => (
        <Text fontSize="12.5px" color="ink.muted">
          {formatDayDate(volume.created_at) || '—'}
        </Text>
      ),
    },
    {
      id: 'size',
      header: 'Size',
      isNumeric: true,
      cell: (volume) => (
        <Text fontSize="13px" color="ink" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          {formatBytes(volume.size_bytes) || '0 B'}
        </Text>
      ),
    },
  ]
  return (
    <DataTable
      columns={columns}
      data={volumes}
      getRowKey={(volume) => volume.name}
      onRowClick={(volume) => !tab.isWorking && tab.toggleVolume(volume.name)}
      size="sm"
    />
  )
}
