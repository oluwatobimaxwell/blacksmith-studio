import { PromptChip } from '@/shared/components/prompt-chip'
import type { StarterPrompt } from '../../utils/starter-prompt'

interface Props {
  prompt: StarterPrompt
  /** Puts the skill's command in the composer; left out when the reader cannot chat. */
  onPick?: (command: string) => void
}

/** One way to open the chat, such as a skill, put in the composer when picked. What it does on hover. */
export function StarterPromptChip({ prompt, onPick }: Props) {
  return (
    <PromptChip
      icon={prompt.icon}
      label={prompt.title}
      hint={prompt.hint}
      onPick={onPick ? () => onPick(prompt.command) : undefined}
    />
  )
}
