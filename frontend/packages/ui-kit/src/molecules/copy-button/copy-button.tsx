import { Check, Copy } from 'lucide-react'
import { useClipboard } from '@chakra-ui/react'
import { IconButton } from '../../atoms/icon-button'
import { Tooltip } from '../../atoms/tooltip'

export interface CopyButtonProps {
  value: string
  label: string
  /** Hidden until its row is hovered (the row has `role="group"`) or it is
   *  focused, for lists where a button on every line is noise. */
  isQuiet?: boolean
}

/** Copies `value`, and says so for a moment. */
export function CopyButton({ value, label, isQuiet }: CopyButtonProps) {
  const { hasCopied, onCopy } = useClipboard(value)
  const quiet = isQuiet && !hasCopied
  return (
    <Tooltip label={hasCopied ? 'Copied' : label} openDelay={200}>
      <IconButton
        aria-label={label}
        size="xs"
        variant="ghost"
        color={hasCopied ? 'success' : 'ink.faint'}
        onClick={onCopy}
        opacity={quiet ? 0 : 1}
        _groupHover={{ opacity: 1 }}
        _focusVisible={{ opacity: 1 }}
        transition="opacity 120ms ease"
        icon={hasCopied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
      />
    </Tooltip>
  )
}
