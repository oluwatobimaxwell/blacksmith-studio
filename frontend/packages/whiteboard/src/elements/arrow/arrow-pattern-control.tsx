import { FieldChoiceControl, type FieldOption } from '../../chrome/controls/field-choice-control'
import type { ControlProps } from '../../registry/element-definition'
import type { LinePattern } from './arrow-element'
import { LineSample } from './line-sample'

const PATTERNS: readonly FieldOption<LinePattern>[] = [
  { value: 'solid', label: 'Solid', icon: <LineSample pattern="solid" /> },
  { value: 'dashed', label: 'Dashed', icon: <LineSample pattern="dashed" /> },
  { value: 'dotted', label: 'Dotted', icon: <LineSample pattern="dotted" /> },
]

/** Whether the selected arrows are drawn solid, dashed or dotted. */
export function ArrowPatternControl(props: ControlProps) {
  return <FieldChoiceControl {...props} field="pattern" label="Pattern" options={PATTERNS} fallback="solid" />
}
