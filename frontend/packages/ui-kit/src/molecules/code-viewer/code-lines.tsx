import { Box, useColorMode } from '@chakra-ui/react'
import { Highlight } from 'prism-react-renderer'
import { Fragment, type ReactNode } from 'react'
import { CodeLineGutter } from './code-line-gutter'
import { CODE_LINE_HEIGHT_PX } from './code-metrics'
import type { CodeLineRange, useLineSelection } from './hooks/use-line-selection'
import type { CodeViewerLanguage } from './code-viewer'
import { prismTheme, type CodeViewerPalette } from './prism-theme'
import './register-languages'

interface CodeLinesProps {
  code: string
  language: CodeViewerLanguage
  palette: CodeViewerPalette
  showLineNumbers: boolean
  wrap: boolean
  firstLineNumber: number
  markedLines?: ReadonlySet<number>
  focusLine?: number
  /** Picking lines from the gutter, with what opens under them; both, or lines cannot be picked. */
  picking?: ReturnType<typeof useLineSelection>
  lineWidget?: (range: CodeLineRange, close: () => void) => ReactNode
  /** The pickable gutter's edges without picking: where an editor of the same file puts its code. */
  pickRoom?: boolean
}

/** The code's lines, highlighted, numbered and marked: what `CodeViewer` shows, and what stands in for an editor of
 *  the same file while it loads, so the two draw every line the same way. */
export function CodeLines({
  code,
  language,
  palette,
  showLineNumbers,
  wrap,
  firstLineNumber,
  markedLines,
  focusLine,
  picking,
  lineWidget,
  pickRoom = false,
}: CodeLinesProps) {
  const { colorMode } = useColorMode()
  const pickable = Boolean(picking && lineWidget)
  return (
    <Highlight code={code.replace(/\n$/, '')} language={language} theme={prismTheme(colorMode, palette)}>
      {({ tokens, getLineProps, getTokenProps }) => (
        <Box
          as="pre"
          fontFamily="mono"
          fontSize="xs"
          lineHeight={`${CODE_LINE_HEIGHT_PX}px`}
          letterSpacing="normal"
          m={0}
          // No ligatures, as in Monaco and VS Code, so a file reads the same here and in the editor.
          sx={{
            fontFeatureSettings: "'liga' 0, 'calt' 0",
            ...(wrap ? { whiteSpace: 'pre-wrap', wordBreak: 'break-word' } : {}),
          }}
        >
          {tokens.map((line, i) => {
            const lineProps = getLineProps({ line })
            const number = i + firstLineNumber
            const isMarked = markedLines?.has(number) ?? false
            const isPicked = picking?.isPicked(number) ?? false
            const isFocused = number === focusLine
            return (
              <Fragment key={i}>
                <Box
                  {...lineProps}
                  display="flex"
                  role={pickable ? 'group' : undefined}
                  bg={isPicked || isFocused ? 'brand.soft' : isMarked ? 'success.soft' : undefined}
                  boxShadow={
                    isPicked || isFocused
                      ? 'inset 2px 0 0 var(--chakra-colors-brand)'
                      : isMarked
                        ? 'inset 2px 0 0 var(--chakra-colors-success)'
                        : undefined
                  }
                  data-marked={isMarked || undefined}
                  data-picked={isPicked || undefined}
                  data-line={number}
                  onMouseEnter={pickable ? () => picking?.enterLine(number) : undefined}
                >
                  {showLineNumbers && (
                    <CodeLineGutter
                      line={number}
                      onPress={pickable ? picking?.pressLine : undefined}
                      pickRoom={pickRoom}
                    />
                  )}
                  <Box as="span" minW={0} flex={1}>
                    {line.map((token, key) => {
                      // `className` is dropped deliberately. Prism
                      // names its token types after what they are —
                      // `table`, `italic`, `bold` — and those land
                      // in the DOM as bare class names that collide
                      // with utility CSS: Tailwind's `.table` is
                      // `display: table`, which turned a TOML
                      // section header into three stacked rows
                      // under one line number. The colours come
                      // from the theme as inline `style`, so the
                      // classes were carrying nothing we use.
                      const { className: _ignored, ...props } = getTokenProps({ token })
                      return <span key={key} {...props} />
                    })}
                  </Box>
                </Box>
                {pickable && picking?.isOpen && picking.range?.end === number && (
                  <Box
                    position="sticky"
                    left={0}
                    w="100cqw"
                    py="sm"
                    whiteSpace="normal"
                    fontFamily="body"
                    fontSize="sm"
                    lineHeight="base"
                  >
                    {lineWidget?.(picking.range, picking.close)}
                  </Box>
                )}
              </Fragment>
            )
          })}
        </Box>
      )}
    </Highlight>
  )
}
