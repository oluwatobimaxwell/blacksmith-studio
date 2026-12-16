import { togglePlace } from '@/features/security/utils'
import { useStudioField } from '@/stores'

/** The place picked on a chat's Security tab radar, kept with the chat's view; null for the whole project. */
export function useRadarPlace(chatId: string) {
  const [place, setPlace] = useStudioField(chatId, 'place')
  return {
    place: place || null,
    pick: (id: string | null) => setPlace(togglePlace(place, id)),
    showAll: () => setPlace(''),
  }
}
