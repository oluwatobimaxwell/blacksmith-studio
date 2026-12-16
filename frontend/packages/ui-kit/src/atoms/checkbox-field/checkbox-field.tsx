import { Checkbox, FormControl, FormErrorMessage, FormHelperText, type CheckboxProps } from '@chakra-ui/react'
import { forwardRef, type ReactNode } from 'react'

export interface CheckboxFieldProps extends Omit<CheckboxProps, 'isInvalid'> {
  label: ReactNode
  helper?: ReactNode
  error?: ReactNode
}

export const CheckboxField = forwardRef<HTMLInputElement, CheckboxFieldProps>(function CheckboxField(
  { label, helper, error, isRequired, isDisabled, ...checkboxProps },
  ref,
) {
  return (
    <FormControl isInvalid={Boolean(error)} isRequired={isRequired} isDisabled={isDisabled}>
      <Checkbox ref={ref} {...checkboxProps}>
        {label}
      </Checkbox>
      {error ? <FormErrorMessage>{error}</FormErrorMessage> : helper ? <FormHelperText>{helper}</FormHelperText> : null}
    </FormControl>
  )
})
