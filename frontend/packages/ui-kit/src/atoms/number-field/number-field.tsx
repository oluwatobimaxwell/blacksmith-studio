import {
  NumberDecrementStepper,
  NumberIncrementStepper,
  NumberInput,
  NumberInputField,
  NumberInputStepper,
  type NumberInputProps,
} from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Field } from '../field'

export interface NumberFieldProps extends Omit<NumberInputProps, 'isInvalid' | 'children'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  placeholder?: string
}

export function NumberField({
  label,
  helper,
  error,
  isRequired,
  isDisabled,
  placeholder,
  ...numberProps
}: NumberFieldProps) {
  return (
    <Field label={label} helper={helper} error={error} isRequired={isRequired} isDisabled={isDisabled}>
      <NumberInput {...numberProps}>
        <NumberInputField placeholder={placeholder} />
        <NumberInputStepper>
          <NumberIncrementStepper />
          <NumberDecrementStepper />
        </NumberInputStepper>
      </NumberInput>
    </Field>
  )
}
