import type { MachineItem, SandboxEntry } from '../utils'
import { BusyMachine } from './busy-machine'
import { HeldMachine } from './held-machine'
import { OpenMachine } from './open-machine'

interface Props {
  items: MachineItem[]
  freeingId: string | undefined
  onFree: (entry: SandboxEntry) => void
}

/** The workspace's machines as tiles, in a grid of the caller's. */
export function MachineTiles({ items, freeingId, onFree }: Props) {
  return (
    <>
      {items.map((item) =>
        item.kind === 'busy' ? (
          <BusyMachine key={item.key} entry={item.entry} isFreeing={freeingId === item.key} onFree={onFree} />
        ) : item.kind === 'open' ? (
          <OpenMachine key={item.key} />
        ) : (
          <HeldMachine key={item.key} />
        ),
      )}
    </>
  )
}
