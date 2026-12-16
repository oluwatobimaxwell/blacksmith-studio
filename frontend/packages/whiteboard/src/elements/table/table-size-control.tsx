import { Table2 } from 'lucide-react'
import { ChoiceControl } from '../../chrome/controls/choice-control'
import type { BoardElement } from '../../model/board-element'
import type { ControlProps } from '../../registry/element-definition'
import { withColumn, withoutColumn, withoutRow, withRow } from './table-cells'
import type { TableElement } from './table-element'

const CHANGES = [
  { label: 'Add row', change: withRow },
  { label: 'Add column', change: withColumn },
  { label: 'Remove last row', change: withoutRow },
  { label: 'Remove last column', change: withoutColumn },
] as const

/** A menu for the selected tables' rows and columns: adding one, or taking the last away. */
export function TableSizeControl({ actions }: ControlProps) {
  return (
    <ChoiceControl
      label="Rows and columns"
      icon={<Table2 size={16} />}
      choices={CHANGES.map(({ label, change }) => ({
        label,
        isChosen: false,
        choose: () =>
          actions.update((element) => change(element as unknown as TableElement) as unknown as BoardElement),
      }))}
    />
  )
}
