import type { LiveDotIntent } from '@blacksmith/ui-kit'
import type { TerminalState } from '../hooks/use-container-terminal'

/** How each state of the terminal reads over it, and its dot. */
export const TERMINAL_STATE_LOOK: Record<TerminalState, { label: string; dot: LiveDotIntent | null }> = {
  connecting: { label: 'Opening a shell in the container…', dot: 'pending' },
  ready: { label: 'Connected. What you type runs inside the container.', dot: 'success' },
  ended: { label: 'The shell ended.', dot: null },
  refused: { label: 'The terminal could not open.', dot: 'danger' },
}
