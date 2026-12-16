import { forwardRef, useMemo, type ReactNode } from 'react'
import { Select, type SelectProps } from '@chakra-ui/react'
import { Field } from '../../atoms/field'
import { Switcher } from '../switcher'
import type { SelectFieldOption } from './select-field-option'
import { optionsOfChildren, switcherItemsOf } from './select-field-options'
import { SelectTrigger } from './select-trigger'
import { useSelectValue } from './use-select-value'

/** Lists longer than this can be searched without asking. */
export const SEARCHABLE_FROM = 8

export interface SelectFieldProps extends Omit<SelectProps, 'isInvalid' | 'size'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  isRequired?: boolean
  isDisabled?: boolean
  /** The choices, when they carry more than `<option>`s can: a flag, words to search by. */
  options?: SelectFieldOption[]
  /** A search box over the list. On by default once there are more than `SEARCHABLE_FROM` choices. */
  isSearchable?: boolean
  searchPlaceholder?: string
  size?: 'sm' | 'md'
}

/**
 * A choice from a list, picked from the kit's Switcher: the same popover as the phone field's country picker, searchable
 * when the list is long. Under it is a real `<select>`, hidden, which holds the value: `register`, a form's reset,
 * `onChange`, a label and a test reach it exactly as before, given `<option>` children or `options`.
 */
export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  {
    label,
    helper,
    error,
    isRequired,
    isDisabled,
    options,
    isSearchable,
    searchPlaceholder,
    size = 'md',
    placeholder,
    children,
    ...selectProps
  },
  ref,
) {
  const choices = useMemo(() => options ?? optionsOfChildren(children), [options, children])
  const items = useMemo(() => switcherItemsOf(choices, placeholder), [choices, placeholder])
  const select = useSelectValue(ref)
  const chosen = choices.find((choice) => choice.value === select.value)
  const shown = chosen?.label ?? placeholder ?? choices[0]?.label ?? ''

  return (
    <Field label={label} helper={helper} error={error} isRequired={isRequired} isDisabled={isDisabled}>
      <Select
        ref={select.ref}
        placeholder={placeholder}
        tabIndex={-1}
        aria-hidden
        // Kept for forms, labels and tests, out of sight and out of the tab order.
        rootProps={{
          position: 'absolute',
          w: '1px',
          h: '1px',
          overflow: 'hidden',
          clipPath: 'inset(50%)',
          whiteSpace: 'nowrap',
        }}
        {...selectProps}
      >
        {options
          ? options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.isDisabled}>
                {option.label}
              </option>
            ))
          : children}
      </Select>
      <Switcher
        current={items.find((item) => item.id === select.value) ?? { id: '', label: shown }}
        items={items}
        onSelect={(item) => select.choose(item.id)}
        isSearchable={isSearchable ?? choices.length > SEARCHABLE_FROM}
        searchPlaceholder={searchPlaceholder}
        matchWidth
        trigger={
          <SelectTrigger
            label={shown}
            leading={chosen?.leading}
            isPlaceholder={!chosen && !!placeholder}
            isInvalid={Boolean(error)}
            isDisabled={isDisabled}
            size={size}
            fieldLabel={typeof label === 'string' ? label : undefined}
          />
        }
      />
    </Field>
  )
})
