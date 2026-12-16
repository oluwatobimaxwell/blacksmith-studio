import type { DiskSurvey } from '@blacksmith/api'
import { DataTable, Text, formatBytes, type DataTableColumn } from '@blacksmith/ui-kit'
import { DISK_PARTS, type DiskPartKind } from '../utils/disk-choices'
import type { MachineDiskTab } from '../hooks/use-machine-disk-tab'
import { RowCheckbox } from './row-checkbox'

type Part = (typeof DISK_PARTS)[number]

/** What Docker keeps that comes back when needed, a row each to free or keep: what it is, what it holds here, and how
 *  much it frees. A row with nothing to free cannot be ticked. */
export function DiskPartsTable({ survey, tab }: { survey: DiskSurvey; tab: MachineDiskTab }) {
  const frees = (kind: DiskPartKind) => survey[kind].reclaimable_bytes
  const isOff = (kind: DiskPartKind) => tab.isWorking || frees(kind) === 0
  const columns: DataTableColumn<Part>[] = [
    {
      id: 'pick',
      header: '',
      width: '40px',
      cell: (part) => (
        <RowCheckbox
          label={part.label}
          isChecked={tab.choices[part.kind]}
          isDisabled={isOff(part.kind)}
          onToggle={() => tab.toggle(part.kind)}
        />
      ),
    },
    {
      id: 'what',
      header: 'What',
      tdProps: { whiteSpace: 'nowrap' },
      cell: (part) => (
        <Text fontSize="13px" color="ink" fontWeight={500}>
          {part.label}
        </Text>
      ),
    },
    {
      id: 'holds',
      header: 'On this server',
      tdProps: { whiteSpace: 'normal' },
      cell: (part) => (
        <Text fontSize="12.5px" color="ink.muted">
          {part.detail(survey)}
        </Text>
      ),
    },
    {
      id: 'frees',
      header: 'Frees',
      isNumeric: true,
      cell: (part) => (
        <Text
          fontSize="13px"
          color={frees(part.kind) ? 'ink' : 'ink.faint'}
          sx={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {frees(part.kind) ? formatBytes(frees(part.kind)) : 'Nothing'}
        </Text>
      ),
    },
  ]
  return (
    <DataTable
      columns={columns}
      data={[...DISK_PARTS]}
      getRowKey={(part) => part.kind}
      onRowClick={(part) => !isOff(part.kind) && tab.toggle(part.kind)}
      size="sm"
    />
  )
}
