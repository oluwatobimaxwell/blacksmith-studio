import { Maximize2, Minimize2 } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import { BarIconButton } from '@/shared/components/studio-frame'
import type { StudioSideState } from '../../hooks/use-studio-side'

/** Widens the tabs over the chat, folding it away; once they are the full width, says how to bring the chat back. */
export function FullWidthSwitch({ side }: { side: StudioSideState }) {
  if (side.side !== 'full')
    return <BarIconButton label="Full width" icon={<Maximize2 size={15} />} onClick={side.toggleFull} />
  return (
    <Button
      size="sm"
      variant="subtle"
      color="ink.muted"
      leftIcon={<Minimize2 size={14} aria-hidden />}
      onClick={side.toggleFull}
    >
      Show session
    </Button>
  )
}
