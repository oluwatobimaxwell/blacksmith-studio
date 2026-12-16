import { useLocalStorage } from '@blacksmith/ui-kit'

/** Whether the ticket's facts are in their rail beside the work, open until closed and then as last left. */
export function useTaskDetailsRail() {
  const [isOpen, setOpen] = useLocalStorage('task:details-open', true)
  return { isOpen, open: () => setOpen(true), close: () => setOpen(false) }
}
