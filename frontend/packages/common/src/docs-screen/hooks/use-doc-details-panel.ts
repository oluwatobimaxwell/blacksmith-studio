import { useBreakpointValue } from '@chakra-ui/react'
import { useLocalStorage } from '@blacksmith/ui-kit'

/** Whether a doc's details sit open beside it: open from tablets up until someone closes them, and then as they left
 *  it. */
export function useDocDetailsPanel() {
  const isWide = useBreakpointValue({ base: false, md: true }, { ssr: false }) ?? false
  const [chosen, setChosen] = useLocalStorage<boolean | null>('doc:details-open', null)
  const isOpen = chosen ?? isWide
  return {
    isOpen,
    toggle: () => setChosen(!isOpen),
    close: () => setChosen(false),
  }
}
