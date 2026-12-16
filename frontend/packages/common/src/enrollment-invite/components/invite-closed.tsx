import { Entrance, EntranceHeadline } from '../../entrance'
import { CLOSED_COPY, type ClosedView } from '../utils'

/** An invite that can no longer be used, and the way on from it. */
export function InviteClosed({ view, onLeave }: { view: ClosedView; onLeave: () => void }) {
  const copy = CLOSED_COPY[view]
  return (
    <Entrance
      headline={<EntranceHeadline eyebrow={copy.eyebrow} title={copy.title} lede={copy.lede} />}
      actionLabel={copy.action}
      onAction={onLeave}
    />
  )
}
