import { useColorMode } from '@chakra-ui/react'
import { useMonaco, type Monaco } from '@monaco-editor/react'
import { useEffect } from 'react'
import { editorChrome, KIT_THEME, kitMonacoTheme } from '../utils'

/** The kit's theme for the editor, defined from the page's colours before it mounts and again when the mode flips. */
export function useKitMonacoTheme() {
  const { colorMode } = useColorMode()
  const monaco = useMonaco()
  const theme = KIT_THEME[colorMode]
  const define = (instance: Monaco) => instance.editor.defineTheme(theme, kitMonacoTheme(colorMode, editorChrome()))

  useEffect(() => {
    if (!monaco) return
    define(monaco)
    monaco.editor.setTheme(theme)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monaco, theme])

  return { theme, beforeMount: define }
}
