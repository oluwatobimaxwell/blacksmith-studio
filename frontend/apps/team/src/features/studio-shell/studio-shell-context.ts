import { createContext } from 'react'
import type { StudioShellState } from './hooks/use-studio-shell-state'

/** The shell's state, for the pages drawn beside its sidebar. */
export const StudioShellContext = createContext<StudioShellState | null>(null)
