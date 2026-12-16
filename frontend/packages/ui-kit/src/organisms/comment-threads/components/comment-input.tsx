import { useRef } from 'react'
import { HStack } from '@chakra-ui/react'
import { ArrowUp } from 'lucide-react'
import { IconButton } from '../../../atoms/icon-button'
import { Textarea } from '../../../atoms/textarea'
import { useAutoGrowTextarea } from '../../../hooks/use-auto-grow-textarea'

interface CommentInputProps {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  canSend: boolean
  label: string
  placeholder: string
  sendLabel: string
  onEscape?: () => void
  fontSize?: string
}

/** A comment being written, growing with what is typed, and its send button: Enter sends it, Shift+Enter starts a new
 *  line, Escape (where given) puts it away. */
export function CommentInput({
  value,
  onChange,
  onSend,
  canSend,
  label,
  placeholder,
  sendLabel,
  onEscape,
  fontSize = '13px',
}: CommentInputProps) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useAutoGrowTextarea({ ref, value, maxHeight: 160 })
  return (
    <HStack align="flex-end" spacing="xs">
      <Textarea
        ref={ref}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            onSend()
          }
          if (event.key === 'Escape') onEscape?.()
        }}
        variant="unstyled"
        resize="none"
        rows={1}
        minH="24px"
        py="2px"
        fontSize={fontSize}
        autoFocus
      />
      <IconButton
        aria-label={sendLabel}
        icon={<ArrowUp size={14} aria-hidden />}
        size="xs"
        variant="primary"
        borderRadius="full"
        isDisabled={!canSend}
        onClick={onSend}
      />
    </HStack>
  )
}
