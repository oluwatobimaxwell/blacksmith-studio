import { useEffect, useRef } from 'react'
import { useWorkingStyle } from '../../screen/hooks/use-working-style'
import { useFlyoutTop } from './use-flyout-top'
import type { QuickActionsRequest } from './use-quick-actions-request'
import { useQuickActionsMenu } from './use-quick-actions-menu'
import { useTicketPicker } from './use-ticket-picker'
import type { PlusMenu } from './use-plus-menu'

/** What the composer's `+` menu shows besides its list: the tickets with their count, the quick actions a slash or the
 *  studio opens it on, the working style, the search the cursor goes to as a picker shows, and where the picker sits. */
export function usePlusMenuPickers(
  projectId: string,
  menu: PlusMenu,
  slash: QuickActionsRequest | null,
  canPickTicket: boolean,
) {
  const tickets = useTicketPicker(projectId, canPickTicket, menu.view === 'tickets', menu.isOpen)
  const quick = useQuickActionsMenu(slash, menu)
  const working = useWorkingStyle()
  const searchRef = useRef<HTMLInputElement | null>(null)
  const flyout = useFlyoutTop(menu.view)

  useEffect(() => {
    if (menu.isOpen) searchRef.current?.focus()
  }, [menu.isOpen, menu.view])

  return {
    tickets,
    quick,
    working,
    searchRef,
    flyout,
    /** Shuts the menu, the tickets' search and the actions' narrowing forgotten. */
    close: () => {
      tickets.search.setQuery('')
      quick.clear()
      menu.close()
    },
  }
}

export type PlusMenuPickers = ReturnType<typeof usePlusMenuPickers>
