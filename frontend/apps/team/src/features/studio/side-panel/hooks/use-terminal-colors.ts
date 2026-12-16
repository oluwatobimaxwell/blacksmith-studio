import { useColorMode } from '@chakra-ui/react'
import { TERMINAL_COLORS } from '../utils/terminal-palette'

/** The terminal's colours for the mode the page is in. */
export function useTerminalColors() {
  const { colorMode } = useColorMode()
  return TERMINAL_COLORS[colorMode === 'dark' ? 'dark' : 'light']
}
