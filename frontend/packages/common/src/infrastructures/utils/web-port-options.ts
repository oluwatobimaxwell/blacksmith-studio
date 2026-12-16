import { FileCode2, PencilLine } from 'lucide-react'
import type { PortEditorOption } from '@blacksmith/ui-kit'
import type { WebPortMode } from './service-edit-values'

/** Where the port the router sends to comes from. */
export const WEB_PORT_OPTIONS: readonly PortEditorOption<WebPortMode>[] = [
  {
    value: 'auto',
    title: 'Automatic',
    description: 'Read from the Compose file at each deploy, so every branch follows its own.',
    icon: FileCode2,
  },
  {
    value: 'own',
    title: 'Set here',
    description: 'The same for every deploy, when the Compose file says none or another.',
    icon: PencilLine,
  },
]

/** The port the router sends to, in one line: `Automatic: 8000 in the Compose file now`. */
export function webPortLine(mode: WebPortMode, port: string, filePort: number | null): string {
  if (mode === 'auto')
    return `Automatic: ${filePort ? `${filePort} in the Compose file now` : 'none in the Compose file yet'}`
  return `Set here: ${port.trim() || 'none'}`
}
