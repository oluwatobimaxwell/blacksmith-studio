import { HStack, useClipboard } from '@chakra-ui/react'
import { Check, Copy, Pencil, RotateCw } from 'lucide-react'
import { IconButton } from '../../../atoms/icon-button'
import { Tooltip } from '../../../atoms/tooltip'

export interface MessageHoverActionsProps {
  /** Text placed on the clipboard by the copy action. */
  text: string
  /** Ask the agent again. Omit to hide the action. */
  onRetry?: () => void
  /** Enter inline edit; saving re-asks with the new text. */
  onEdit?: () => void
}

/**
 * Small icon row revealed on hover. Copy is offered on any message
 * with text — anyone's, agent turns included. Retry and Edit are
 * passed only where they can actually act, so an agent turn shows
 * just the one icon. A plain row rather than a kebab: at most three
 * actions is few enough to show outright, and retry shouldn't cost an
 * extra click to find.
 */
export function MessageHoverActions({ text, onRetry, onEdit }: MessageHoverActionsProps) {
  const { hasCopied, onCopy } = useClipboard(text)

  return (
    <HStack gap="0px">
      <Tooltip label={hasCopied ? 'Copied' : 'Copy'} openDelay={400}>
        <IconButton
          aria-label="Copy message"
          icon={hasCopied ? <Check size={13} /> : <Copy size={13} />}
          variant="ghost"
          size="xs"
          onClick={onCopy}
        />
      </Tooltip>
      {onEdit && (
        <Tooltip label="Edit & retry" openDelay={400}>
          <IconButton
            aria-label="Edit and retry"
            icon={<Pencil size={13} />}
            variant="ghost"
            size="xs"
            onClick={onEdit}
          />
        </Tooltip>
      )}
      {onRetry && (
        <Tooltip label="Retry" openDelay={400}>
          <IconButton aria-label="Retry" icon={<RotateCw size={13} />} variant="ghost" size="xs" onClick={onRetry} />
        </Tooltip>
      )}
    </HStack>
  )
}
