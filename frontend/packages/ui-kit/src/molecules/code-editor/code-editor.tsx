import type { ChangeEvent } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { toCodeViewerLanguage } from '../code-viewer/language'
import { CodeEditorGutter } from './code-editor-gutter'
import { CodeEditorHighlight } from './code-editor-highlight'
import { useCodeEditing } from './hooks/use-code-editing'
import { CODE_EDITOR_FONT_SIZE, CODE_EDITOR_LINE_H } from './utils/code-editor-metrics'

export interface CodeEditorProps {
  value: string
  onChange: (value: string) => void
  /** A language name or fence alias (`ts`, `python`, `yaml`, …); anything unknown is plain text. */
  language?: string
  placeholder?: string
  /** ⌘/Ctrl+Enter. */
  onSubmit?: () => void
  /** The height it starts at, in lines; it grows with the code up to `maxH`, then scrolls. */
  minRows?: number
  maxH?: string
  'aria-label'?: string
  isDisabled?: boolean
}

/**
 * Code typed with highlighting and line numbers, indenting like an editor: Tab and Shift+Tab, Enter keeping the
 * indent. A plain text box takes the typing, see-through, over the highlighted code, so selecting, undo, pasting and
 * screen readers all work as in any text box.
 */
export function CodeEditor({
  value,
  onChange,
  language,
  placeholder,
  onSubmit,
  minRows = 6,
  maxH = '360px',
  'aria-label': ariaLabel,
  isDisabled = false,
}: CodeEditorProps) {
  const editing = useCodeEditing(value, onChange, onSubmit)
  return (
    <Box
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="md"
      bg="surface.subtle"
      overflow="hidden"
      opacity={isDisabled ? 0.6 : 1}
      transition="border-color 0.15s, box-shadow 0.15s"
      _focusWithin={{ borderColor: 'brand', boxShadow: '0 0 0 1px var(--chakra-colors-brand)' }}
    >
      <Box overflow="auto" maxH={maxH}>
        <Flex
          w="max-content"
          minW="full"
          fontFamily="mono"
          fontSize={CODE_EDITOR_FONT_SIZE}
          lineHeight={`${CODE_EDITOR_LINE_H}px`}
        >
          <CodeEditorGutter count={value.split('\n').length} />
          <Box display="grid" flex={1} px="md" py="sm" minH={`${minRows * CODE_EDITOR_LINE_H}px`}>
            <CodeEditorHighlight code={value} language={toCodeViewerLanguage(language)} />
            <Box
              as="textarea"
              ref={editing.ref}
              value={value}
              onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value)}
              onKeyDown={editing.onKeyDown}
              onFocus={editing.onFocus}
              placeholder={placeholder}
              aria-label={ariaLabel}
              disabled={isDisabled}
              rows={1}
              wrap="off"
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              gridArea="1 / 1"
              w="full"
              m={0}
              p={0}
              border={0}
              outline="none"
              resize="none"
              overflow="hidden"
              bg="transparent"
              color="transparent"
              whiteSpace="pre"
              sx={{
                font: 'inherit',
                tabSize: 2,
                caretColor: 'var(--chakra-colors-ink)',
                '&::placeholder': { color: 'ink.faint' },
                '&::selection': { bg: 'brand.soft' },
              }}
            />
          </Box>
        </Flex>
      </Box>
    </Box>
  )
}
