import { forwardRef } from 'react'
import { Input, Text, type InputProps } from '@blacksmith/ui-kit'
import { DOCUMENT_INPUT_SIZES, type DocumentInputSize } from '../utils/document-input-sizes'

interface DocumentInputProps extends Omit<InputProps, 'variant' | 'size'> {
  size?: DocumentInputSize
  error?: string
}

/** A line written straight onto the page rather than into a box. */
export const DocumentInput = forwardRef<HTMLInputElement, DocumentInputProps>(function DocumentInput(
  { size = 'line', error, ...rest },
  ref,
) {
  return (
    <>
      <Input
        ref={ref}
        variant="unstyled"
        h="auto"
        color="ink"
        _disabled={{ opacity: 1, cursor: 'default' }}
        aria-invalid={!!error}
        {...DOCUMENT_INPUT_SIZES[size]}
        {...rest}
      />
      {error && (
        <Text fontSize="12px" color="danger" mt="xs">
          {error}
        </Text>
      )}
    </>
  )
})
