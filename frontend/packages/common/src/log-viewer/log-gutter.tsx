import type { MouseEvent } from 'react'
import { Box } from '@chakra-ui/react'
import { GUTTER_PLUS_ROOM_PX, GutterPlus } from '@blacksmith/ui-kit'
import type { LogViewerLine } from './log-viewer'

interface Props {
  line: LogViewerLine
  gutterW: string
  index: number
  isPicked: boolean
  /** Starts a pick from the line, or stretches the last one to it with Shift; none where lines are not picked. */
  onPress?: (index: number, extend: boolean) => void
}

/** A log line's number or time, left of it. Where lines are picked to hand to the chat, pressing it, or the plus that
 *  shows at its left as the pointer passes, starts a pick there, as in a file's code. */
export function LogGutter({ line, gutterW, index, isPicked, onPress }: Props) {
  const press = (event: MouseEvent) => {
    if (event.button !== 0 || !onPress) return
    // Keeps the browser from starting a text selection across the log.
    event.preventDefault()
    onPress(index, event.shiftKey)
  }
  return (
    <Box
      as="span"
      position="relative"
      display={{ base: 'none', sm: 'flex' }}
      justifyContent="flex-end"
      flexShrink={0}
      minW={onPress ? `calc(${gutterW} + ${GUTTER_PLUS_ROOM_PX}px)` : gutterW}
      color={isPicked ? 'slate.200' : 'slate.600'}
      userSelect="none"
      sx={{ fontVariantNumeric: 'tabular-nums' }}
      cursor={onPress ? 'pointer' : undefined}
      onMouseDown={onPress ? press : undefined}
      _hover={onPress ? { color: 'slate.200' } : undefined}
    >
      {onPress && (
        <GutterPlus
          label={`Pick line ${line.gutter} for the chat`}
          onMouseDown={press}
          bg="slate.100"
          color="night.canvas"
        />
      )}
      {line.gutter}
    </Box>
  )
}
