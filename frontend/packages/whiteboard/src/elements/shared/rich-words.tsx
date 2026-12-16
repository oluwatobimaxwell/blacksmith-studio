import { Box } from '@chakra-ui/react'
import { markedRuns } from './inline-marks'
import { RichRun } from './rich-run'
import { wordLines } from './word-lines'
import { LIST_INDENT } from './word-styles'

interface Props {
  text: string
}

/** Words with their marks drawn: each line its own, bulleted or numbered lines with their marker hanging before
 *  them. */
export function RichWords({ text }: Props) {
  return (
    <>
      {wordLines(text).map((line, index) => (
        <Box key={index} minH="1lh" display={line.list ? 'flex' : 'block'}>
          {line.list && (
            <Box as="span" flexShrink={0} w={LIST_INDENT} textAlign="left">
              {line.list === 'bullet' ? '•' : `${line.number}.`}
            </Box>
          )}
          <Box as="span" minW={0}>
            {markedRuns(line.words).map((run, at) => (
              <RichRun key={at} run={run} />
            ))}
          </Box>
        </Box>
      ))}
    </>
  )
}
