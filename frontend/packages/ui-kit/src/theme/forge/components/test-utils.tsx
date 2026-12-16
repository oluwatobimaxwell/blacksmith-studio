import { ThemeProvider } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { classicTheme } from '../..'

/** Renders its children under the classic theme, inside the forge
 *  provider the shared `render` sets up. */
export function Classic({ children }: { children: ReactNode }) {
  return <ThemeProvider theme={classicTheme}>{children}</ThemeProvider>
}

export const token = (scale: string, name: string) => `var(--chakra-${scale}-${name.replace('.', '-')})`

export { declarations } from '@blacksmith/test-utils'

/** What every forge primitive must draw on keyboard focus. */
export const FOCUS_OUTLINE = {
  outline: '2px solid',
  'outline-color': 'var(--chakra-colors-focus)',
  'outline-offset': '3px',
}
