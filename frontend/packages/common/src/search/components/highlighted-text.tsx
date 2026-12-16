import { Box, type BoxProps } from '@chakra-ui/react'
import { segmentMatches } from '../utils'

interface HighlightedTextProps extends BoxProps {
  text: string
  terms?: string[]
}

/**
 * Emphasis by weight and contrast, not by a yellow box. A highlighted
 * background turns a scannable line into a striped one, and at three
 * or four matches per snippet the stripes win over the sentence.
 */
export function HighlightedText({ text, terms, ...rest }: HighlightedTextProps) {
  return (
    <Box as="span" {...rest}>
      {segmentMatches(text, terms).map((segment, index) =>
        segment.isMatch ? (
          <Box key={`${segment.text}-${index}`} as="mark" bg="transparent" color="ink" fontWeight={600}>
            {segment.text}
          </Box>
        ) : (
          <Box as="span" key={`${segment.text}-${index}`}>
            {segment.text}
          </Box>
        ),
      )}
    </Box>
  )
}
