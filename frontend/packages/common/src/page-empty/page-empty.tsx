import type { ReactNode } from 'react'
import { EmptyState, Flex } from '@blacksmith/ui-kit'

interface Props {
  icon: ReactNode
  title: ReactNode
  description: ReactNode
  /** The way to the first thing, usually one button or a menu of them. */
  action?: ReactNode
  /** Drawn inside a framed list rather than on the page, where it takes no height of its own. */
  isFramed?: boolean
}

/** A page with nothing on it yet: its empty state in the middle of the screen, the same on every page. Pair it with
 *  `Page`'s `isEmpty`, which leaves the breadcrumb and header out. */
export function PageEmpty({ icon, title, description, action, isFramed = false }: Props) {
  return (
    <Flex minH={isFramed ? undefined : '70vh'} align="center" justify="center">
      <EmptyState icon={icon} title={title} description={description} action={action} />
    </Flex>
  )
}
