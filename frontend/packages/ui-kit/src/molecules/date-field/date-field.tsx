import { forwardRef, type ReactNode } from 'react'
import { CalendarDays } from 'lucide-react'
import { Field } from '../../atoms/field'
import { DatePicker, type DatePreset } from '../date-picker'
import { formatIsoDate } from '../date-picker/utils'
import { SelectTrigger } from '../select-field/select-trigger'

export interface DateFieldProps {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  isRequired?: boolean
  isDisabled?: boolean
  /** ISO `YYYY-MM-DD`, or empty when no date is picked. */
  value: string
  /** The picked date as ISO `YYYY-MM-DD`, or empty once it is cleared. */
  onChange: (next: string) => void
  /** Shown in place of a date while there is none. */
  placeholder?: string
  /** Inclusive bounds, ISO `YYYY-MM-DD`. */
  minDate?: string
  maxDate?: string
  /** Quick picks under the calendar. Default: Today, Tomorrow and Next week. `[]` hides them. */
  presets?: DatePreset[]
  /** A Clear button under the calendar. Default: on unless the field is required. */
  allowClear?: boolean
  size?: 'sm' | 'md'
}

/**
 * A date picked from the kit's calendar: the field reads like the kit's other inputs, "24 Oct 2026" with a calendar
 * mark, and opens the calendar under it. Controlled: a form holds the value, through `Controller` with
 * react-hook-form. The ref reaches the field's button, so a form can focus it on an error.
 */
export const DateField = forwardRef<HTMLButtonElement, DateFieldProps>(function DateField(
  {
    label,
    helper,
    error,
    isRequired,
    isDisabled,
    value,
    onChange,
    placeholder = 'Pick a date',
    minDate,
    maxDate,
    presets,
    allowClear,
    size = 'md',
  },
  ref,
) {
  return (
    <Field label={label} helper={helper} error={error} isRequired={isRequired} isDisabled={isDisabled}>
      <DatePicker
        value={value || null}
        onChange={(next) => onChange(next ?? '')}
        presets={presets}
        allowClear={allowClear ?? !isRequired}
        minDate={minDate}
        maxDate={maxDate}
        isDisabled={isDisabled}
        trigger={
          <SelectTrigger
            ref={ref}
            label={formatIsoDate(value) || placeholder}
            leading={<CalendarDays size={14} aria-hidden />}
            isPlaceholder={!value}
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
