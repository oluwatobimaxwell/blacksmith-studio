import { Input, InputGroup, InputLeftElement, InputRightElement, type InputProps } from '@chakra-ui/react'
import { forwardRef, type ReactNode } from 'react'
import { Field } from '../field'

export interface TextFieldProps extends Omit<InputProps, 'isInvalid'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  /** See `Field`. Holds a line for the error before there is one. */
  reserveMessageSpace?: boolean
  isRequired?: boolean
  isDisabled?: boolean
  /** Decorative element painted inside the input on the left (e.g. an icon). */
  leftIcon?: ReactNode
  /** Interactive element on the right of the input (e.g. show/hide toggle). */
  rightElement?: ReactNode
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, helper, error, reserveMessageSpace, isRequired, isDisabled, leftIcon, rightElement, ...inputProps },
  ref,
) {
  const input = <Input ref={ref} {...inputProps} />

  const body =
    leftIcon || rightElement ? (
      // The group takes the input's size too: it is what sizes the
      // icon slots, which otherwise stay `md` height in a larger field
      // and sit above its middle.
      <InputGroup size={inputProps.size}>
        {leftIcon && (
          <InputLeftElement pointerEvents="none" color="ink.muted">
            {leftIcon}
          </InputLeftElement>
        )}
        {input}
        {rightElement && <InputRightElement>{rightElement}</InputRightElement>}
      </InputGroup>
    ) : (
      input
    )

  return (
    <Field
      label={label}
      helper={helper}
      error={error}
      reserveMessageSpace={reserveMessageSpace}
      isRequired={isRequired}
      isDisabled={isDisabled}
    >
      {body}
    </Field>
  )
})
