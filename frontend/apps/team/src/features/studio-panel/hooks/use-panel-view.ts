import { useLocalStorage } from '@blacksmith/ui-kit'
import { PANEL_OPEN_KEY } from '../utils/panel-keys'

/** Whether the panel is open, closed until first asked for, as last left on any page. */
export function usePanelView() {
  const [isOpen, setOpen] = useLocalStorage(PANEL_OPEN_KEY, false)
  return {
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
  }
}
