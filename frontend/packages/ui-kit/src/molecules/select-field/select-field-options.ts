import { Children, isValidElement, type ReactNode } from 'react'
import type { SwitcherItem } from '../switcher'
import type { SelectFieldOption } from './select-field-option'

/** The `<option>`s a select was given, as choices. */
export function optionsOfChildren(children: ReactNode): SelectFieldOption[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ value?: string | number; children?: ReactNode }>(child) || child.type !== 'option') return []
    const label = Children.toArray(child.props.children).join('')
    return [{ value: String(child.props.value ?? label), label }]
  })
}

/** The choices as the switcher lists them, after the placeholder as a row that clears the choice, as a native select
 *  offers it. */
export function switcherItemsOf(options: SelectFieldOption[], placeholder?: string): SwitcherItem[] {
  const items = options.map(({ value, label, leading, keywords, description, isDisabled }) => ({
    id: value,
    label,
    avatar: leading,
    keywords,
    description,
    isDisabled,
  }))
  return placeholder ? [{ id: '', label: placeholder }, ...items] : items
}
