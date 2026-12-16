import { useState, type KeyboardEvent } from 'react'
import { HStack, VStack } from '@chakra-ui/react'
import { Button } from '../../../atoms/button'
import { Text } from '../../../atoms/text'
import { Textarea } from '../../../atoms/textarea'

export interface MessageEditorProps {
  initialText: string
  onSave: (text: string) => void
  onCancel: () => void
}

/**
 * Inline editor swapped in for a message's content while the owner is
 * editing it. Enter saves, Shift+Enter inserts a newline, Escape
 * cancels. Save is disabled when the draft is empty or unchanged —
 * clearing a message is "unsend", not an empty edit.
 */
export function MessageEditor({ initialText, onSave, onCancel }: MessageEditorProps) {
  const [text, setText] = useState(initialText)
  const trimmed = text.trim()
  const canSave = trimmed.length > 0 && trimmed !== initialText.trim()

  const commit = () => {
    if (canSave) onSave(trimmed)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      commit()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onCancel()
    }
  }

  return (
    <VStack align="stretch" gap="8px" w="full">
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        autoFocus
        rows={2}
        fontSize="15px"
        resize="vertical"
        aria-label="Edit message"
      />
      <HStack gap="8px">
        <Button size="sm" variant="primary" onClick={commit} isDisabled={!canSave}>
          Save
        </Button>
        <Button size="sm" variant="subtle" onClick={onCancel}>
          Cancel
        </Button>
        <Text as="span" fontSize="11px" color="ink.faint">
          Enter to save · Esc to cancel
        </Text>
      </HStack>
    </VStack>
  )
}
