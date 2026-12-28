import { Bot, FileCode2, Layers, SquareTerminal, type LucideIcon } from 'lucide-react'
import type { PanelSelection } from './panel-selection'

/** What each kind of step picked in the chat is called where it opens, and its icon. */
export const STEP_TITLES: Record<PanelSelection['type'], { label: string; Icon: LucideIcon }> = {
  work: { label: 'Work', Icon: Layers },
  edit: { label: 'Changed file', Icon: FileCode2 },
  command: { label: 'Command', Icon: SquareTerminal },
  'sub-agent': { label: 'Transcript', Icon: Bot },
}
