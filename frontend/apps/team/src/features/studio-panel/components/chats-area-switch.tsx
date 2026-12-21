import { Flex, SegmentedControl, Text } from '@blacksmith/ui-kit'
import type { ChatsArea } from '../utils/chats-area'
import { CHATS_AREA_TABS } from '../utils/chats-area-tabs'
import { CHATS_AREA_TITLES } from '../utils/chats-area-titles'

interface Props {
  area: ChatsArea
  onChange: (area: ChatsArea) => void
}

/** Atop the sidebar's list: what it lists, and a small switch between the plain chats and the studio's chats on the
 *  code. */
export function ChatsAreaSwitch({ area, onChange }: Props) {
  return (
    <Flex align="center" justify="space-between" gap="sm">
      <Text fontSize="15px" fontWeight={600} color="ink" letterSpacing="-0.01em">
        {CHATS_AREA_TITLES[area]}
      </Text>
      <SegmentedControl
        options={CHATS_AREA_TABS}
        value={area}
        onChange={onChange}
        size="xs"
        variant="quiet"
        isFullWidth={false}
        ariaLabel="What the sidebar lists"
      />
    </Flex>
  )
}
