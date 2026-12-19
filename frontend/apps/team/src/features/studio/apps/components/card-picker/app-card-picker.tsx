import { Box } from '@chakra-ui/react'
import type { ChatTarget } from '@/api/hooks/chat'
import { useAppCardPicker } from '../../hooks/use-app-card-picker'
import { cardFromApp, type AppCardRef, type ComposerAppCard } from '../../utils/app-card'
import { AppScreen } from '../app-screen'

interface Props {
  target: ChatTarget
  offered: ComposerAppCard
  onPicked: (card: AppCardRef) => void
}

/** A card's picking screen, in its app's sandbox. */
export function AppCardPicker({ target, offered, onPicked }: Props) {
  const host = useAppCardPicker(target, offered, onPicked)
  const title = cardFromApp(offered.card.label, offered.appName)
  return (
    <Box h="480px">
      <AppScreen frame={{ src: offered.card.url, title, host }} />
    </Box>
  )
}
