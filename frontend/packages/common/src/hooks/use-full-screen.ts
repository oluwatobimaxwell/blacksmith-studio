import { useLocalStorage } from '@blacksmith/ui-kit'

/** Whether a modal fills the screen, remembered under `key` so it opens the way it was left. `isFullScreen` and
 *  `onToggleFullScreen` spread straight onto the kit's modals; `setFullScreen` is for opening it so on purpose. */
export function useFullScreen(key: string, initial = false) {
  const [isFullScreen, setFullScreen] = useLocalStorage(key, initial)
  return { isFullScreen, onToggleFullScreen: () => setFullScreen(!isFullScreen), setFullScreen }
}
