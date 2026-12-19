import { AttachmentCard, IconTile } from '@blacksmith/ui-kit'
import { outsideAppGlyph } from '../../apps/utils/app-icon'
import { cardFromApp, type AppCardRef } from '../../apps/utils/app-card'

interface Props {
  card: AppCardRef
  onRemove: () => void
}

/** One of an app's cards, picked to go with the next message. */
export function AppCardChip({ card, onRemove }: Props) {
  return (
    <AttachmentCard
      mark={<IconTile icon={outsideAppGlyph(card.icon)} />}
      title={card.title}
      meta={cardFromApp(card.label, card.appName)}
      tooltip={card.text}
      onRemove={onRemove}
      removeLabel={`Remove ${card.label} ${card.title}`}
    />
  )
}
