import { useMemo } from 'react'
import type { ToolUseRenderer } from '@blacksmith/ui-kit'
import { useToolCardRenderer, type ToolCardView } from '@blacksmith/common/tool-cards'
import { StudioOfferCard } from '../components/studio-offer-card'
import type { GoToStudio } from './use-go-to-studio'

/** How the plain chat draws the agent's tool calls: its offer of the studio as a card to go there, the page's own
 *  tools as the page draws them, and the rest as any chat draws them. */
export function usePlainChatRenderer(
  { go, isGoing }: GoToStudio,
  pageViews?: Readonly<Record<string, ToolCardView>>,
): ToolUseRenderer {
  const views = useMemo(
    () => ({
      ...pageViews,
      offer_studio: {
        working: 'Offering the studio',
        render: (card: { data: Record<string, unknown> }) => {
          const brief = String(card.data.brief ?? '')
          return <StudioOfferCard brief={brief} onGo={() => go(brief)} isGoing={isGoing} />
        },
      },
    }),
    [go, isGoing, pageViews],
  )
  return useToolCardRenderer({ views })
}
