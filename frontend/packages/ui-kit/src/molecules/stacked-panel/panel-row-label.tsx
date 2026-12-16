import type { ReactNode } from 'react'
import { Text } from '../../atoms/text'

/**
 * The small caps label at the top of a panel row.
 *
 * Faint and wide on purpose: it names the row for somebody scanning
 * the column and gets out of the way of whatever the row is actually
 * saying. A heading here would compete with the page's own.
 */
export function PanelRowLabel({ children }: { children: ReactNode }) {
  return (
    <Text
      variant="eyebrow"
      fontSize="10.5px"
      color="ink.faint"
      letterSpacing="0.16em"
      fontWeight={600}
      textTransform="uppercase"
    >
      {children}
    </Text>
  )
}
