import { useLocalStorage } from '@blacksmith/ui-kit'
import { useBrowserPermission } from './use-browser-permission'

const OFFERED_KEY = 'browser-notices:offered'

/** The offer to turn browser notifications on, made once: while a reply is under way, to someone this browser has
 *  not asked yet. Either answer ends it. */
export function useBrowserNoticesOffer(isWorking: boolean) {
  const { permission, ask } = useBrowserPermission()
  const [isOffered, setOffered] = useLocalStorage(OFFERED_KEY, false)

  return {
    isShown: isWorking && permission === 'default' && !isOffered,
    turnOn: async () => {
      setOffered(true)
      await ask()
    },
    dismiss: () => setOffered(true),
  }
}
