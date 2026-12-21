import { SegmentedControl } from '@blacksmith/ui-kit'
import type { ChatsArea } from '../utils/chats-area'
import { CHATS_AREA_TABS } from '../utils/chats-area-tabs'

interface Props {
  area: ChatsArea
  onChange: (area: ChatsArea) => void
}

/** In the sidebar's head, beside the project: a small switch between the plain chats and the studio's chats on the
 *  code, each named in its tooltip. */
export function ChatsAreaSwitch({ area, onChange }: Props) {
  return (
    <SegmentedControl
      options={CHATS_AREA_TABS}
      value={area}
      onChange={onChange}
      size="xs"
      variant="quiet"
      isFullWidth={false}
      ariaLabel="What the sidebar lists"
    />
  )
}
