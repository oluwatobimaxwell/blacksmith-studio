import type { ReactElement } from 'react'
import type { ControlProps } from '../../registry/element-definition'
import { ChoiceControl } from './choice-control'

export interface FieldOption<V extends string> {
  value: V
  label: string
  icon: ReactElement
}

interface Props<V extends string> extends ControlProps {
  /** The field of the selected elements the menu sets. */
  field: string
  label: string
  options: readonly FieldOption<V>[]
  /** What the field means when it is left out. */
  fallback: V
}

/** A bar menu that sets one field of what is selected to one of its options, showing the one in force. */
export function FieldChoiceControl<V extends string>({ elements, actions, field, label, options, fallback }: Props<V>) {
  const valueOf = (element: unknown) => ((element as Record<string, V | undefined>)[field] ?? fallback) as V
  const current = options.find((option) => option.value === valueOf(elements[0])) ?? options[0]!
  return (
    <ChoiceControl
      label={label}
      icon={current.icon}
      choices={options.map((option) => ({
        label: option.label,
        icon: option.icon,
        isChosen: elements.every((element) => valueOf(element) === option.value),
        choose: () => actions.update((element) => ({ ...element, [field]: option.value })),
      }))}
    />
  )
}
