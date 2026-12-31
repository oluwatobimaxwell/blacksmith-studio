import { RecordRow } from '@blacksmith/ui-kit'
import type { SandboxEntry } from '../utils'
import { MachineMark } from './machine-mark'
import { SandboxFreeAction } from './sandbox-free-action'

interface Props {
  entry: SandboxEntry
  isFreeing: boolean
  onFree: (entry: SandboxEntry) => void
}

/** A sandbox in use, as a row: what it runs for, marked by what it is doing, whose it is and freeing it. */
export function BusyMachineRow({ entry, isFreeing, onFree }: Props) {
  return (
    <RecordRow
      isOnPage
      hasNestedControls
      start={<MachineMark sandbox={entry.sandbox} size={14} />}
      title={entry.title}
      subtitle={entry.line}
      end={<SandboxFreeAction entry={entry} isFreeing={isFreeing} onFree={onFree} />}
    />
  )
}
