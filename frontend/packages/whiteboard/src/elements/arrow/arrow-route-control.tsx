import { dockIcon } from '@blacksmith/ui-kit'
import { CornerDownRight, MoveUpRight, Spline } from 'lucide-react'
import { FieldChoiceControl, type FieldOption } from '../../chrome/controls/field-choice-control'
import type { ControlProps } from '../../registry/element-definition'
import type { ArrowRoute } from './arrow-element'

const ROUTES: readonly FieldOption<ArrowRoute>[] = [
  { value: 'elbow', label: 'Elbow', icon: dockIcon(CornerDownRight) },
  { value: 'straight', label: 'Straight', icon: dockIcon(MoveUpRight) },
  { value: 'curved', label: 'Curved', icon: dockIcon(Spline) },
]

/** How the selected arrows run between their ends. */
export function ArrowRouteControl(props: ControlProps) {
  return <FieldChoiceControl {...props} field="route" label="Route" options={ROUTES} fallback="elbow" />
}
