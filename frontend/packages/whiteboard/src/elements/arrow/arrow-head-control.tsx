import { dockIcon } from '@blacksmith/ui-kit'
import { ArrowRight, Circle, Minus } from 'lucide-react'
import { FieldChoiceControl, type FieldOption } from '../../chrome/controls/field-choice-control'
import type { ControlProps } from '../../registry/element-definition'
import type { ArrowHead } from './arrow-element'

const HEADS: readonly FieldOption<ArrowHead>[] = [
  { value: 'arrow', label: 'Arrow', icon: dockIcon(ArrowRight) },
  { value: 'circle', label: 'Dot', icon: dockIcon(Circle) },
  { value: 'none', label: 'None', icon: dockIcon(Minus) },
]

/** What the selected arrows end in. */
export function ArrowHeadControl(props: ControlProps) {
  return <FieldChoiceControl {...props} field="head" label="End" options={HEADS} fallback="arrow" />
}
