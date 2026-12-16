import { Textarea, type TextareaProps } from '@chakra-ui/react'
import { forwardRef, type ReactNode } from 'react'
import { Field } from '../field'

export interface TextareaFieldProps extends Omit<TextareaProps, 'isInvalid'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  isRequired?: boolean
  isDisabled?: boolean
}

export const TextareaField = forwardRef<HTMLTextAreaElement, TextareaFieldProps>(function TextareaField(
  { label, helper, error, isRequired, isDisabled, ...textareaProps },
  ref,
) {
  return (
    <Field label={label} helper={helper} error={error} isRequired={isRequired} isDisabled={isDisabled}>
      <Textarea ref={ref} {...textareaProps} />
    </Field>
  )
})
