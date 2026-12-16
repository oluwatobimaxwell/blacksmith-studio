import { Box } from '@chakra-ui/react'
import { useTextStyle } from '@blacksmith/ui-kit'
import { splitInlineCode } from './split-inline-code'

/** A reviewer's sentence with its backticked names drawn as code. */
export function InlineCodeText({ children }: { children: string }) {
  const codeStyle = useTextStyle('inlineCode')
  return (
    <>
      {splitInlineCode(children).map((run, index) =>
        run.isCode ? (
          <Box as="span" key={index} sx={codeStyle}>
            {run.text}
          </Box>
        ) : (
          run.text
        ),
      )}
    </>
  )
}
