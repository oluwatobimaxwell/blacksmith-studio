import { ArrowUp } from 'lucide-react'
import { IconButton } from '@blacksmith/ui-kit'

/** Sends what was typed to the agent, at the end of a box that asks it something. */
export function SendToAgentButton({ isDisabled, onClick }: { isDisabled: boolean; onClick: () => void }) {
  return (
    <IconButton
      aria-label="Send to the agent"
      icon={<ArrowUp size={14} aria-hidden />}
      size="xs"
      variant="primary"
      borderRadius="full"
      isDisabled={isDisabled}
      onClick={onClick}
    />
  )
}
