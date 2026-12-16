import { Radio, RadioGroup, Stack, type RadioGroupProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Field } from '../field'

export interface RadioOption {
  value: string
  label: ReactNode
  /** Shown but not choosable: an option that exists and is not ready. */
  isDisabled?: boolean
}

export interface RadioFieldProps extends Omit<RadioGroupProps, 'isInvalid' | 'children'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  isRequired?: boolean
  isDisabled?: boolean
  options: RadioOption[]
  direction?: 'row' | 'column'
}

export function RadioField({
  label,
  helper,
  error,
  isRequired,
  isDisabled,
  options,
  direction = 'column',
  ...groupProps
}: RadioFieldProps) {
  return (
    <Field label={label} helper={helper} error={error} isRequired={isRequired} isDisabled={isDisabled}>
      <RadioGroup {...groupProps}>
        <Stack direction={direction} spacing={direction === 'row' ? 5 : 2}>
          {options.map((opt) => (
            <Radio key={opt.value} value={opt.value} isDisabled={opt.isDisabled}>
              {opt.label}
            </Radio>
          ))}
        </Stack>
      </RadioGroup>
    </Field>
  )
}
