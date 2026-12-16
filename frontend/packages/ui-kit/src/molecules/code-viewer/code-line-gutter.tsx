import type { MouseEvent } from 'react'
import { Box } from '@chakra-ui/react'
import { GutterPlus } from '../gutter-plus/gutter-plus'
import { codeGutterBox } from './code-gutter-box'

interface Props {
  line: number
  /** Pressing the number picks the line, as the start of a run when dragged. */
  onPress?: (line: number, extend: boolean) => void
  /** Room for the pick plus, whether or not lines can be picked: the same edges as a pickable gutter. */
  pickRoom?: boolean
}

/**
 * A line's number. Where lines can be picked, the number is what you press,
 * and a plus shows at its left as the pointer passes, as on GitHub.
 */
export function CodeLineGutter({ line, onPress, pickRoom = false }: Props) {
  if (!onPress) {
    return (
      <Box {...codeGutterBox(pickRoom)} aria-hidden>
        {line}
      </Box>
    )
  }
  const press = (e: MouseEvent) => {
    if (e.button !== 0) return
    // Keeps the browser from starting a text selection across the code.
    e.preventDefault()
    onPress(line, e.shiftKey)
  }
  return (
    <Box {...codeGutterBox(true)} position="relative" cursor="pointer" onMouseDown={press} _hover={{ color: 'ink' }}>
      <GutterPlus label={`Comment on line ${line}`} onMouseDown={press} />
      {line}
    </Box>
  )
}
