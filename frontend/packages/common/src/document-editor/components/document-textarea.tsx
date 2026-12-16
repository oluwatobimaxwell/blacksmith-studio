import { useRef } from 'react'
import { Textarea, useAutoGrowTextarea, type TextareaProps } from '@blacksmith/ui-kit'
import { DOCUMENT_INPUT_SIZES, type DocumentInputSize } from '../utils/document-input-sizes'

interface DocumentTextareaProps extends Omit<TextareaProps, 'variant' | 'size' | 'value'> {
  size?: DocumentInputSize
  value: string
}

/** A line written straight onto the page that wraps, growing to fit, where a long one would run out of sight. */
export function DocumentTextarea({ size = 'line', value, ...rest }: DocumentTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useAutoGrowTextarea({ ref, value })
  return (
    <Textarea
      ref={ref}
      variant="unstyled"
      rows={1}
      minH="auto"
      p={0}
      resize="none"
      overflow="hidden"
      color="ink"
      value={value}
      {...DOCUMENT_INPUT_SIZES[size]}
      {...rest}
    />
  )
}
