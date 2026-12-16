import { Box } from '@chakra-ui/react'
import Editor, { type OnMount } from '@monaco-editor/react'
import '../utils/monaco-setup'
import type { SourceEditorProps } from '../source-editor-props'
import { useEditorReveal, useKitMonacoTheme, useSourceEditorMount } from '../hooks'
import { colourAs, EDITOR_OPTIONS, MARK_STYLES, monacoLanguage } from '../utils'
import { SourcePlaceholder } from './source-placeholder'

/** Loaded on demand by `SourceEditor`, so Monaco is fetched only once an editor opens. Fades in over the file as the
 *  viewer drew it, once it has drawn its own. */
export default function MonacoSourceEditor({
  value,
  onChange,
  language,
  path,
  onSave,
  markedLines,
  focusLine,
  startLine,
  ...boxProps
}: SourceEditorProps) {
  const { theme, beforeMount } = useKitMonacoTheme()
  const { onMount } = useSourceEditorMount({ onSave, markedLines, focusLine, startLine })
  const { shown, settled, reveal, onFadeEnd } = useEditorReveal()
  const mount: OnMount = (instance, monaco) => {
    onMount(instance, monaco)
    void reveal(instance.getModel()?.uri.toString() ?? '')
  }
  return (
    <Box position="relative" flex={1} minH={0} sx={MARK_STYLES} {...boxProps}>
      {!settled && <SourcePlaceholder value={value} language={language} position="absolute" inset={0} />}
      <Box
        position="absolute"
        inset={0}
        opacity={shown ? 1 : 0}
        transition="opacity 0.12s ease-out"
        onTransitionEnd={(event) => event.target === event.currentTarget && onFadeEnd()}
      >
        <Editor
          path={path}
          value={value}
          language={monacoLanguage(language)}
          theme={theme}
          beforeMount={(monaco) => {
            beforeMount(monaco)
            if (path) colourAs(monaco.Uri.parse(path).toString(), language ?? 'plain')
          }}
          onMount={mount}
          onChange={(next) => onChange?.(next ?? '')}
          loading={null}
          options={EDITOR_OPTIONS}
        />
      </Box>
    </Box>
  )
}
