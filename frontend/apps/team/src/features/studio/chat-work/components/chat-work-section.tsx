import { DetailRow } from '../../screen/components/details/detail-row'
import { DetailRows } from '../../screen/components/details/detail-rows'
import { DetailSection } from '../../screen/components/details/detail-section'
import type { ChatWorkArea } from '../utils/chat-work'

/** What the chat worked on in one tab, a row each, opened there with a click. */
export function ChatWorkSection({ area }: { area: ChatWorkArea }) {
  return (
    <DetailSection id={area.id} label={area.label} summary={area.summary}>
      <DetailRows>
        {area.items.map((item) => (
          <DetailRow key={item.key} icon={item.icon} to={item.open} meta={item.meta}>
            {item.label}
          </DetailRow>
        ))}
      </DetailRows>
    </DetailSection>
  )
}
