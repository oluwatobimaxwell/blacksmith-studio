import { useState } from 'react'
import type { ChatTarget } from '@/api/hooks/chat'
import { useAppCardOffers } from '../../apps/hooks/use-app-card-offers'
import type { AppCardRef, ComposerAppCard } from '../../apps/utils/app-card'
import type { PlusMenu } from './use-plus-menu'

/** The apps' cards in the `+` menu: each one offered, and the one being picked on its app's screen, which shuts the
 *  menu while it is open and adds what is picked to the message. */
export function useAppCardPicking(target: ChatTarget, menu: PlusMenu, add: (card: AppCardRef) => void) {
  const offers = useAppCardOffers(target.kind)
  const [picking, setPicking] = useState<ComposerAppCard | null>(null)
  return {
    offers,
    picking,
    pick: (offered: ComposerAppCard) => {
      menu.close()
      setPicking(offered)
    },
    picked: (card: AppCardRef) => {
      add(card)
      setPicking(null)
    },
    close: () => setPicking(null),
  }
}
