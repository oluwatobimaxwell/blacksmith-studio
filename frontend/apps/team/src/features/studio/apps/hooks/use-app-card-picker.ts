import type { ChatTarget } from '@/api/hooks/chat'
import { appCardRefOf, type AppCardRef, type ComposerAppCard } from '../utils/app-card'
import type { AppBridgeHost } from '../utils/app-bridge-host'
import { useAppHostContext } from './use-app-host-context'

/** A card's picker, open on its app's screen for it: told where it is like a tab, keeping no view and writing no
 *  messages; what it hands back is added to the message. */
export function useAppCardPicker(
  target: ChatTarget,
  offered: ComposerAppCard,
  onPicked: (card: AppCardRef) => void,
): AppBridgeHost {
  return {
    context: useAppHostContext(target, null),
    api: offered.api,
    onCard: (picked) => onPicked(appCardRefOf(offered, picked)),
  }
}
