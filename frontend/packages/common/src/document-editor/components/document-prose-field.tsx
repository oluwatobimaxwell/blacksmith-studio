import { useRef } from 'react'
import { HINT_PLACEHOLDER, Textarea, useAutoGrowTextarea } from '@blacksmith/ui-kit'

interface DocumentProseFieldProps {
  value: string
  onChange: (next: string) => void
  /** Names it for a screen reader; the section's heading names it on screen. */
  label: string
  placeholder?: string
  isDisabled?: boolean
  /** How tall it stands while empty. */
  minRows?: number
}

/** Writing in the document itself: no box around it, a faint wash on hover to say it can be written in, growing as
 *  it fills. */
export function DocumentProseField({
  value,
  onChange,
  label,
  placeholder,
  isDisabled,
  minRows = 1,
}: DocumentProseFieldProps) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useAutoGrowTextarea({ ref, value })
  return (
    <Textarea
      ref={ref}
      aria-label={label}
      variant="unstyled"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      isDisabled={isDisabled}
      rows={minRows}
      resize="none"
      overflow="hidden"
      mx="-sm"
      px="sm"
      py="xs"
      w="calc(100% + 16px)"
      borderRadius="sm"
      fontSize="15px"
      lineHeight="1.7"
      color="ink"
      transition="background-color 120ms ease"
      _hover={isDisabled ? undefined : { bg: 'surface.subtle' }}
      _focus={{ bg: 'transparent' }}
      _placeholder={HINT_PLACEHOLDER}
      _disabled={{ opacity: 1, cursor: 'default' }}
    />
  )
}
