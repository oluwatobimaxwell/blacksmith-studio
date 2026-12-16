import { HStack, PinInput, PinInputField, type PinInputProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Field } from '../field'

export interface PinFieldProps extends Omit<PinInputProps, 'isInvalid' | 'children'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  isRequired?: boolean
  isDisabled?: boolean
  length?: number
}

export function PinField({ label, helper, error, isRequired, isDisabled, length = 6, ...pinProps }: PinFieldProps) {
  return (
    <Field label={label} helper={helper} error={error} isRequired={isRequired} isDisabled={isDisabled}>
      <HStack spacing="sm">
        <PinInput {...pinProps}>
          {Array.from({ length }).map((_, i) => (
            <PinInputField key={i} />
          ))}
        </PinInput>
      </HStack>
    </Field>
  )
}
