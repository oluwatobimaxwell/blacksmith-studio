import { Box, type BoxProps } from '@chakra-ui/react'
import type { CodeViewerLanguage } from '../../code-viewer'
import { CodeLines } from '../../code-viewer/code-lines'
import { firstLines, PLACEHOLDER_LINES, SOURCE_METRICS } from '../utils'

interface Props extends BoxProps {
  value?: string
  language?: CodeViewerLanguage
}

/**
 * The file as the viewer draws it, where Monaco will draw it, while Monaco loads or starts: the viewer's own lines,
 * with the pickable gutter's edges, which Monaco is set up to match. So the editor arriving over it moves nothing. A
 * skeleton here read as the file being fetched again, which it is not.
 */
export function SourcePlaceholder({ value = '', language = 'plain', ...boxProps }: Props) {
  return (
    <Box
      flex={1}
      minH={0}
      overflow="hidden"
      bg="surface.canvas"
      p={`${SOURCE_METRICS.paddingTop}px`}
      aria-hidden
      {...boxProps}
    >
      <CodeLines
        code={firstLines(value, PLACEHOLDER_LINES)}
        language={language}
        palette="vivid"
        showLineNumbers
        wrap={false}
        firstLineNumber={1}
        pickRoom
      />
    </Box>
  )
}
