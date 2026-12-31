import { RecordList } from '@blacksmith/ui-kit'
import type { MachineItem, SandboxEntry } from '../utils'
import { BusyMachineRow } from './busy-machine-row'
import { HeldMachineRow } from './held-machine-row'
import { OpenMachineRow } from './open-machine-row'

interface Props {
  items: MachineItem[]
  freeingId: string | undefined
  onFree: (entry: SandboxEntry) => void
}

/** The workspace's machines as rows. */
export function MachineRows({ items, freeingId, onFree }: Props) {
  return (
    <RecordList
      isOnPage
      items={items}
      getItemKey={(item) => item.key}
      renderItem={(item) =>
        item.kind === 'busy' ? (
          <BusyMachineRow entry={item.entry} isFreeing={freeingId === item.key} onFree={onFree} />
        ) : item.kind === 'open' ? (
          <OpenMachineRow />
        ) : (
          <HeldMachineRow />
        )
      }
    />
  )
}
