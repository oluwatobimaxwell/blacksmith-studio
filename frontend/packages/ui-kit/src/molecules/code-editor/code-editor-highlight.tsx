import { Box, useColorMode } from '@chakra-ui/react'
import { Highlight } from 'prism-react-renderer'
import type { CodeViewerLanguage } from '../code-viewer'
import { prismTheme } from '../code-viewer/prism-theme'
import '../code-viewer/register-languages'
import { CODE_EDITOR_LINE_H } from './utils/code-editor-metrics'

/** The code, highlighted, drawn under the text box that takes the typing. */
export function CodeEditorHighlight({ code, language }: { code: string; language: CodeViewerLanguage }) {
  const { colorMode } = useColorMode()
  return (
    <Highlight code={code} language={language} theme={prismTheme(colorMode)}>
      {({ tokens, getLineProps, getTokenProps }) => (
        <Box
          as="pre"
          aria-hidden
          gridArea="1 / 1"
          m={0}
          p={0}
          whiteSpace="pre"
          pointerEvents="none"
          sx={{ font: 'inherit' }}
        >
          {tokens.map((line, index) => (
            <Box key={index} {...getLineProps({ line })} h={`${CODE_EDITOR_LINE_H}px`}>
              {line.map((token, at) => (
                <span key={at} {...getTokenProps({ token })} />
              ))}
            </Box>
          ))}
        </Box>
      )}
    </Highlight>
  )
}
