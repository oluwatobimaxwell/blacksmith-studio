import { dockIcon } from '@blacksmith/ui-kit'
import { AlignCenter, AlignLeft, AlignRight } from 'lucide-react'
import type { ControlProps } from '../../registry/element-definition'
import { FieldChoiceControl, type FieldOption } from './field-choice-control'

const ALIGNS: readonly FieldOption<'left' | 'center' | 'right'>[] = [
  { value: 'left', label: 'Left', icon: dockIcon(AlignLeft) },
  { value: 'center', label: 'Centre', icon: dockIcon(AlignCenter) },
  { value: 'right', label: 'Right', icon: dockIcon(AlignRight) },
]

/** Which way the words of what is selected line up. */
export function AlignControl(props: ControlProps) {
  return <FieldChoiceControl {...props} field="textAlign" label="Align" options={ALIGNS} fallback="center" />
}
