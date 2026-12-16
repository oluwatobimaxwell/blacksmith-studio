import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'

/** Both families sit in a box this wide, so the names beside them
 *  line up down the column whichever one a row got. */
const BOX = '15px'

/** The square a file's icon sits in. */
export function IconBox({ children }: { children: ReactNode }) {
  return (
    <Flex as="span" w={BOX} h={BOX} align="center" justify="center" flexShrink={0}>
      {children}
    </Flex>
  )
}
