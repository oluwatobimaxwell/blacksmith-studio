import { FileCode2, PencilLine, Shuffle } from 'lucide-react'
import type { PortEditorOption } from '@blacksmith/ui-kit'
import type { PortsMode } from './service-edit-values'

export interface PortsModeOption extends PortEditorOption<PortsMode> {
  /** Said under it when it opens no port. */
  emptyLabel: string
}

/** The three places a service's ports on the server can come from, in the order the drawer offers them. */
export const PORTS_MODE_OPTIONS: readonly PortsModeOption[] = [
  {
    value: 'file',
    title: 'As the Compose file says',
    description: 'Opens the ports its ports: entry lists.',
    icon: FileCode2,
    emptyLabel: 'Its Compose file opens no ports on the server.',
  },
  {
    value: 'own',
    title: 'Set here',
    description: 'Pick each server port for this environment.',
    icon: PencilLine,
    emptyLabel: '',
  },
  {
    value: 'auto',
    title: 'Automatic',
    description: 'A free port at its first deploy, kept after. Each branch gets its own.',
    icon: Shuffle,
    emptyLabel: 'Its Compose file says no port it listens on, so none can be given.',
  },
]

/** The option a mode is. */
export function portsModeOption(mode: PortsMode): PortsModeOption {
  return PORTS_MODE_OPTIONS.find((option) => option.value === mode)!
}
