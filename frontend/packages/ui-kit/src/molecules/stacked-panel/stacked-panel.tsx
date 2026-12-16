import type { ReactNode } from 'react'
import { type BoxProps } from '@chakra-ui/react'
import { Surface } from '../../atoms/surface'

export interface StackedPanelProps extends Omit<BoxProps, 'children'> {
  children?: ReactNode
}

/**
 * A panel of stacked rows, hairlined rather than boxed.
 *
 * The alternative is a card per row, and a column of cards reads as a
 * set of competing offers when what is meant is one surface answering
 * one question — "what is pressing right now", "where do I stand".
 * Separators between rows say the same thing with less furniture.
 *
 * The rule is drawn by the panel, not by the rows, so a row does not
 * have to know whether it is last. Rows that render `null` collapse
 * without leaving a hanging line, which is what happens when each row
 * carries its own top border and the one above it is conditional.
 */
export function StackedPanel({ children, ...rest }: StackedPanelProps) {
  return (
    <Surface
      display="flex"
      flexDirection="column"
      borderRadius="xl"
      px="lg"
      py={0}
      sx={{
        '> *:not(:last-child)': {
          borderBottom: '1px solid',
          borderColor: 'border.subtle',
        },
      }}
      {...rest}
    >
      {children}
    </Surface>
  )
}
