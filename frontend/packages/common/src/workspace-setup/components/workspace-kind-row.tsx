import type { KeyboardEvent } from 'react'
import { RadioRow } from '@blacksmith/ui-kit'
import type { WorkspaceKindOption } from '../../workspace-app/types'

interface Props {
  option: WorkspaceKindOption
  isPicked: boolean
  startLabel: string | null
  onPick: () => void
  onKeyDown: (event: KeyboardEvent) => void
}

/** One kind to pick: its icon, title, how it starts free and what it is for, with a radio mark. */
export function WorkspaceKindRow({
  option: { title, description, icon },
  isPicked,
  startLabel,
  onPick,
  onKeyDown,
}: Props) {
  return (
    <RadioRow
      icon={icon}
      title={title}
      description={description}
      aside={startLabel}
      isPicked={isPicked}
      onPick={onPick}
      onKeyDown={onKeyDown}
    />
  )
}
