import { cssColorHex } from './css-color-hex'

/** The greys the editor is framed in, read from the theme that is showing. */
export interface EditorChrome {
  background: string
  lineNumber: string
  activeLineNumber: string
  line: string
  selection: string
  border: string
  marked: string
  markedBar: string
}

const TOKENS: Record<keyof EditorChrome, string> = {
  background: 'surface-canvas',
  lineNumber: 'ink-faint',
  activeLineNumber: 'ink-muted',
  line: 'surface-subtle',
  selection: 'border',
  border: 'border-subtle',
  marked: 'success-soft',
  markedBar: 'success',
}

/** Read off the page's Chakra variables, which already answer for the theme and the colour mode. */
export function editorChrome(): EditorChrome {
  const style = getComputedStyle(document.documentElement)
  const read = (token: string) =>
    cssColorHex(style.getPropertyValue(`--chakra-colors-${token}`).trim() || 'transparent')
  return Object.fromEntries(Object.entries(TOKENS).map(([key, token]) => [key, read(token)])) as unknown as EditorChrome
}
