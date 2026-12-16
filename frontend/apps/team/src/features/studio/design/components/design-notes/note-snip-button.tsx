import { Scissors } from 'lucide-react'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'
import type { SnipState } from '../../hooks/use-snip'

/** Snipping the page in the frame to draw on, from the note being written. Hidden where the browser cannot capture
 *  the screen. */
export function NoteSnipButton({ snip }: { snip: SnipState }) {
  if (!snip.isSupported) return null
  return (
    <Tooltip
      label={
        snip.isPromptFree
          ? 'Snip the page to draw on it'
          : 'Snip the page to draw on it. Your browser asks to share this tab.'
      }
      openDelay={300}
    >
      <IconButton
        aria-label="Snip the page"
        icon={<Scissors size={15} aria-hidden />}
        size="sm"
        variant="ghost"
        isLoading={snip.isBusy}
        onClick={() => void snip.start()}
      />
    </Tooltip>
  )
}
