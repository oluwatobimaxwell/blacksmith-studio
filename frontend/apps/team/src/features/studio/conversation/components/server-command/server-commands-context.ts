import { createContext, useContext } from 'react'
import type { StudioServerCommands } from '../../hooks/use-studio-server-commands'

/** The commands the teammate asked to run on the server, for the cards that show them. */
export const ServerCommandsContext = createContext<StudioServerCommands | null>(null)

export function useServerCommands(): StudioServerCommands {
  const commands = useContext(ServerCommandsContext)
  if (!commands) throw new Error('useServerCommands needs the studio chat above it')
  return commands
}
