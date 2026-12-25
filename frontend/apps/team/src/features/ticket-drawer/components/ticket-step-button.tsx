import type { LucideIcon } from 'lucide-react'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'

interface Props {
  icon: LucideIcon
  /** Where it goes, as the tooltip says it; none at an end of the board. */
  label: string
  onStep: (() => void) | null
}

/** One of the drawer's arrows to the ticket before or after this one. */
export function TicketStepButton({ icon: Icon, label, onStep }: Props) {
  return (
    <Tooltip label={label} openDelay={300}>
      <IconButton
        aria-label={label}
        size="xs"
        variant="ghost"
        color="ink.faint"
        _hover={{ color: 'ink' }}
        icon={<Icon size={15} aria-hidden />}
        isDisabled={!onStep}
        onClick={onStep ?? undefined}
      />
    </Tooltip>
  )
}
