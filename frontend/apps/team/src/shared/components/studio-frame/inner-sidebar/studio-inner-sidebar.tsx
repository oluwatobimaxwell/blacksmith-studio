import { useLayoutEffect, type ReactNode } from 'react'
import { HStack } from '@chakra-ui/react'
import { useInnerSidebar } from './inner-sidebar-context'
import { InnerSidebarPanel } from './inner-sidebar-panel'
import { InnerSidebarSheetClose } from './inner-sidebar-sheet-close'
import { InnerSidebarToggle } from './inner-sidebar-toggle'

interface Props {
  /** What the rail page is, at the sidebar's head. */
  title: string
  /** Beside the title, such as a way to add one. */
  action?: ReactNode
  /** Its sections. */
  children: ReactNode
  /** Pinned to its foot, apart from the sections: what the page stands on, such as its server. */
  footer?: ReactNode
}

/** A rail page's own list, drawn in the frame's sidebar column: what the page can open, grouped, the open one marked,
 *  scrolling on its own, with the toggle that folds the column away or keeps it open. Drawn, it tells the frame the
 *  column has something to show. Another page's, shown from its rail entry, has no toggle: that page is not open. On a
 *  phone, drawn in a sheet, it closes the sheet instead. */
export function StudioInnerSidebar({ title, action, children, footer }: Props) {
  const fold = useInnerSidebar()
  const setFilled = fold?.setFilled
  useLayoutEffect(() => {
    setFilled?.(true)
    return () => setFilled?.(false)
  }, [setFilled])
  return (
    <InnerSidebarPanel
      title={title}
      footer={footer}
      action={
        <HStack spacing="xs" flexShrink={0}>
          {action}
          {fold?.isSheetOpen && <InnerSidebarSheetClose onClose={fold.closeSheet} />}
          {fold && !fold.isSheetOpen && !fold.isPreviewing && (
            <InnerSidebarToggle isCollapsed={fold.isCollapsed} onToggle={fold.toggle} />
          )}
        </HStack>
      }
    >
      {children}
    </InnerSidebarPanel>
  )
}
