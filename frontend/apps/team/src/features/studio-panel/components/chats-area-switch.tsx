import { UnderlineTabs } from '@blacksmith/ui-kit'
import type { ChatsArea } from '../utils/chats-area'
import { CHATS_AREA_TABS } from '../utils/chats-area-tabs'

interface Props {
  area: ChatsArea
  onChange: (area: ChatsArea) => void
}

/** Atop the sidebar's list: whether it lists the plain chats or the studio's chats on the code. */
export function ChatsAreaSwitch({ area, onChange }: Props) {
  return <UnderlineTabs tabs={CHATS_AREA_TABS} value={area} onChange={onChange} ariaLabel="What the sidebar lists" />
}
