import { ChoiceControl } from '../../chrome/controls/choice-control'
import type { ControlProps } from '../../registry/element-definition'
import { ShapeKindIcon } from './shape-kind-icon'
import { SHAPE_KIND_NAMES } from './shape-kind-names'
import { SHAPE_KINDS } from './shape-outlines'

/** Which kind of shape the selected blocks are. */
export function ShapeKindControl({ elements, actions }: ControlProps) {
  return (
    <ChoiceControl
      label="Shape"
      icon={<ShapeKindIcon variant={String(elements[0]?.kind)} />}
      choices={SHAPE_KINDS.map((kind) => ({
        label: SHAPE_KIND_NAMES[kind],
        icon: <ShapeKindIcon variant={kind} />,
        isChosen: elements.every((element) => element.kind === kind),
        choose: () => actions.update((element) => (element.type === 'shape' ? { ...element, kind } : element)),
      }))}
    />
  )
}
