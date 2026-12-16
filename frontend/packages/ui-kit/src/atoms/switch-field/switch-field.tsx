import { Box, FormControl, FormErrorMessage, FormHelperText, HStack, Switch, type SwitchProps } from '@chakra-ui/react'
import { forwardRef, type ReactNode } from 'react'

export interface SwitchFieldProps extends Omit<SwitchProps, 'isInvalid'> {
  label: ReactNode
  helper?: ReactNode
  error?: ReactNode
}

export const SwitchField = forwardRef<HTMLInputElement, SwitchFieldProps>(function SwitchField(
  { label, helper, error, isRequired, isDisabled, id, ...switchProps },
  ref,
) {
  const inputId = id ?? switchProps.name
  return (
    <FormControl isInvalid={Boolean(error)} isRequired={isRequired} isDisabled={isDisabled}>
      <HStack spacing="sm" align="center">
        <Switch ref={ref} id={inputId} {...switchProps} />
        <Box
          as="label"
          {...{ htmlFor: inputId }}
          fontFamily="body"
          fontSize="13px"
          color="ink"
          cursor="pointer"
          letterSpacing="normal"
        >
          {label}
        </Box>
      </HStack>
      {error ? <FormErrorMessage>{error}</FormErrorMessage> : helper ? <FormHelperText>{helper}</FormHelperText> : null}
    </FormControl>
  )
})
