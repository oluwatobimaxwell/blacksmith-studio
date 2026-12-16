import { Box } from '@chakra-ui/react'
import { CODE_EDITOR_LINE_H } from './utils/code-editor-metrics'

/** The line numbers down the left, staying put while the code scrolls sideways. */
export function CodeEditorGutter({ count }: { count: number }) {
  return (
    <Box
      aria-hidden
      position="sticky"
      left={0}
      zIndex={1}
      flexShrink={0}
      py="sm"
      px="sm"
      minW="40px"
      textAlign="right"
      color="ink.faint"
      bg="surface.subtle"
      borderRight="1px solid"
      borderColor="border.subtle"
      userSelect="none"
    >
      {Array.from({ length: count }, (_, index) => (
        <Box key={index} h={`${CODE_EDITOR_LINE_H}px`}>
          {index + 1}
        </Box>
      ))}
    </Box>
  )
}
