import { FieldChoiceControl, type FieldOption } from '../../chrome/controls/field-choice-control'
import type { ControlProps } from '../../registry/element-definition'
import type { LineWeight } from './arrow-element'
import { LINE_WIDTHS } from './arrow-stroke'
import { LineSample } from './line-sample'

const WEIGHTS: readonly FieldOption<LineWeight>[] = [
  { value: 'thin', label: 'Thin', icon: <LineSample width={LINE_WIDTHS.thin} /> },
  { value: 'regular', label: 'Regular', icon: <LineSample width={LINE_WIDTHS.regular} /> },
  { value: 'thick', label: 'Thick', icon: <LineSample width={LINE_WIDTHS.thick} /> },
]

/** How thick the selected arrows are. */
export function ArrowWeightControl(props: ControlProps) {
  return <FieldChoiceControl {...props} field="weight" label="Thickness" options={WEIGHTS} fallback="thin" />
}
