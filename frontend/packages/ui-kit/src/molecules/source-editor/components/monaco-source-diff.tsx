import { Box } from '@chakra-ui/react'
import { DiffEditor } from '@monaco-editor/react'
import '../utils/monaco-setup'
import type { SourceDiffProps } from '../source-diff-props'
import { useKitMonacoTheme } from '../hooks'
import { colourAs, EDITOR_OPTIONS, monacoLanguage, plainBrackets } from '../utils'
import { SourcePlaceholder } from './source-placeholder'

/** Loaded on demand by `SourceDiff`. */
export default function MonacoSourceDiff({ original, modified, language, path, ...boxProps }: SourceDiffProps) {
  const { theme, beforeMount } = useKitMonacoTheme()
  return (
    <Box flex={1} minH={0} {...boxProps}>
      <DiffEditor
        original={original}
        modified={modified}
        originalModelPath={path ? `original/${path}` : undefined}
        modifiedModelPath={path ? `modified/${path}` : undefined}
        language={monacoLanguage(language)}
        theme={theme}
        beforeMount={(monaco) => {
          beforeMount(monaco)
          for (const side of ['original', 'modified'])
            if (path) colourAs(monaco.Uri.parse(`${side}/${path}`).toString(), language ?? 'plain')
        }}
        onMount={(diff) => {
          plainBrackets(diff.getOriginalEditor().getModel())
          plainBrackets(diff.getModifiedEditor().getModel())
        }}
        loading={<SourcePlaceholder value={modified} language={language} />}
        options={{
          ...EDITOR_OPTIONS,
          readOnly: true,
          originalEditable: false,
          renderSideBySide: true,
          renderOverviewRuler: false,
        }}
      />
    </Box>
  )
}
