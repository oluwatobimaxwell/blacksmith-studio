import type { ColorMode } from '@blacksmith/apps-ui'

export function systemColorMode(): ColorMode {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
