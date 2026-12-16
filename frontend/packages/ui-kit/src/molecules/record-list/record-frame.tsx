import type { ReactNode } from 'react'
import { type BoxProps } from '@chakra-ui/react'
import { Surface } from '../../atoms/surface'

export interface RecordFrameProps extends Omit<BoxProps, 'children'> {
  children?: ReactNode
}

/**
 * The card a list of records sits in: one outline, one radius, and
 * hairlines between whatever is put inside it.
 *
 * `RecordList` draws itself with this, and it is exported for the
 * surfaces that need the same object without a list in it — a page
 * whose whole answer is "there is nothing here yet" should say so
 * inside the frame its rows would have filled, not floating beside
 * it.
 */
export function RecordFrame({ children, ...rest }: RecordFrameProps) {
  return (
    <Surface
      borderRadius="lg"
      p={0}
      sx={{
        '& > * + *': {
          borderTopWidth: '1px',
          borderTopStyle: 'solid',
          borderColor: 'border.subtle',
        },
      }}
      {...rest}
    >
      {children}
    </Surface>
  )
}
