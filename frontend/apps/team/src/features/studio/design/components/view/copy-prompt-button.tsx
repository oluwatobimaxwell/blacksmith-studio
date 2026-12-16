import { Bot, Check } from 'lucide-react'
import { useClipboard } from '@chakra-ui/react'
import { Button } from '@blacksmith/ui-kit'

/** Copies a prompt to paste to a coding agent, and says so for a moment. */
export function CopyPromptButton({ prompt }: { prompt: string }) {
  const { hasCopied, onCopy } = useClipboard(prompt)
  return (
    <Button
      size="sm"
      variant="secondary"
      leftIcon={hasCopied ? <Check size={14} aria-hidden /> : <Bot size={14} aria-hidden />}
      onClick={onCopy}
    >
      {hasCopied ? 'Copied: paste it to your agent' : 'Copy a prompt for your coding agent'}
    </Button>
  )
}
