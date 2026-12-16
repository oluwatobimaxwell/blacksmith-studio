import { RotateCw } from 'lucide-react'
import { CopyButton, Flex, IconButton, Tooltip } from '@blacksmith/ui-kit'

interface Props {
  /** What the bubble shows, for the clipboard. */
  text: string
  /** Sends the message again; none where it cannot be. */
  onResend?: () => void
}

/** Under a message of the developer's, on hover: copying its words, and sending it again. */
export function OwnerBubbleActions({ text, onResend }: Props) {
  return (
    <Flex align="center" gap="2px">
      <CopyButton value={text} label="Copy message" isQuiet />
      {onResend && (
        <Tooltip label="Send again" openDelay={200}>
          <IconButton
            aria-label="Send again"
            icon={<RotateCw size={13} aria-hidden />}
            size="xs"
            variant="ghost"
            color="ink.faint"
            opacity={0}
            _groupHover={{ opacity: 1 }}
            _focusVisible={{ opacity: 1 }}
            transition="opacity 120ms ease"
            onClick={onResend}
          />
        </Tooltip>
      )}
    </Flex>
  )
}
