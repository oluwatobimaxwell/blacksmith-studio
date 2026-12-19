import type { ChatTarget } from '@/api/hooks/chat'
import type { AppCardRef } from '../../apps/utils/app-card'
import { useComposerList } from './use-composer-list'

/** The apps' cards picked for the next message. */
export function useComposerAppCards(target: ChatTarget) {
  const list = useComposerList<AppCardRef>(target, 'app-cards')
  return {
    appCards: list.items,
    addAppCard: (card: AppCardRef) => list.add([card]),
    removeAppCard: list.remove,
    clearAppCards: list.clear,
  }
}
