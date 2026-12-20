import { Plus } from 'lucide-react'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'

/** Opens the form for a new app, on the line of the launcher's Apps heading. */
export function LauncherNewAppButton({ onNewApp }: { onNewApp: () => void }) {
  return (
    <Tooltip label="New app" openDelay={300}>
      <IconButton
        aria-label="New app"
        icon={<Plus size={14} aria-hidden />}
        variant="ghost"
        size="xs"
        color="ink.faint"
        onClick={onNewApp}
      />
    </Tooltip>
  )
}
