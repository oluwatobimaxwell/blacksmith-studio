import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import type { Rect } from '../../model/geometry'
import { LINE_HEIGHT } from './text-sizes'

interface Props {
  box: Rect
  size: number
  color: string
  align?: 'left' | 'center' | 'right'
  /** Centred up and down, as in a block; else from the top, as plain words. */
  middle?: boolean
  inset?: number
  children: ReactNode
}

/** Words laid in a box on the board, as HTML inside the drawing, so they wrap, take marks and use the kit's font. */
export function WordsBox({ box, size, color, align = 'center', middle = true, inset = 12, children }: Props) {
  return (
    <foreignObject x={box.x} y={box.y} width={box.w} height={box.h} style={{ overflow: 'visible' }}>
      <Box
        w="100%"
        h="100%"
        p={`${inset}px`}
        display="flex"
        flexDirection="column"
        justifyContent={middle ? 'center' : 'flex-start'}
        textAlign={align}
        color={color}
        fontFamily="body"
        fontSize={`${size}px`}
        lineHeight={LINE_HEIGHT}
        overflowWrap="anywhere"
        userSelect="none"
        pointerEvents="none"
      >
        {children}
      </Box>
    </foreignObject>
  )
}
