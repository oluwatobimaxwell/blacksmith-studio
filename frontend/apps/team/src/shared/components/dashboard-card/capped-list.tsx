import type { ReactNode } from 'react'
import { DrawerPanel, useDisclosure } from '@blacksmith/ui-kit'
import { SeeAllButton } from './see-all-button'

interface Props<T> {
  items: T[]
  /** How many the card lists before the rest are a click away. */
  shown: number
  /** The list of whichever items, in the card and in the drawer alike. */
  render: (items: T[]) => ReactNode
  /** What the drawer is called, and the line under its name. */
  title: string
  subtitle?: string
}

/** A card's list cut to its first few, and the way to all of them: a button saying how many there are, opening every
 *  one in a drawer from the right. */
export function CappedList<T>({ items, shown, render, title, subtitle }: Props<T>) {
  const all = useDisclosure()
  return (
    <>
      {render(items.slice(0, shown))}
      {items.length > shown && (
        <>
          <SeeAllButton count={items.length} onClick={all.onOpen} />
          <DrawerPanel isOpen={all.isOpen} onClose={all.onClose} title={title} subtitle={subtitle} size="sm">
            {render(items)}
          </DrawerPanel>
        </>
      )}
    </>
  )
}
