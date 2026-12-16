import { FormControl, FormLabel, FormHelperText, FormErrorMessage, type FormControlProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'

export interface FieldProps extends Omit<FormControlProps, 'children' | 'isInvalid' | 'label'> {
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  /** Hold a line of space under the control even when there is no
   *  message to put in it.
   *
   *  For forms that are vertically centred, where an error appearing
   *  grows the column and re-centres everything above it: the heading
   *  somebody is reading moves as they are reading it. Off by default,
   *  because a form laid out from the top wants the space back. */
  reserveMessageSpace?: boolean
  children: ReactNode
}

export function Field({ label, helper, error, reserveMessageSpace, children, ...rest }: FieldProps) {
  return (
    <FormControl isInvalid={Boolean(error)} {...rest}>
      {label && <FormLabel>{label}</FormLabel>}
      {children}
      {error ? (
        <FormErrorMessage>{error}</FormErrorMessage>
      ) : helper ? (
        <FormHelperText>{helper}</FormHelperText>
      ) : reserveMessageSpace ? (
        // `FormHelperText` rather than a plain box: it is the same
        // 11.5px on a 6px margin the error message uses, so the space
        // held is exactly the space the error will need.
        <FormHelperText aria-hidden visibility="hidden">
          &nbsp;
        </FormHelperText>
      ) : null}
    </FormControl>
  )
}
