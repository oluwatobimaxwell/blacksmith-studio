import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { BAR_HEIGHT } from '@/shared/components/studio-frame'
import { useTransitionPending } from '@/shared/hooks'
import type { StudioTabsState } from '../../hooks/use-studio-tabs'
import type { StudioSideState } from '../../hooks/use-studio-side'
import { switchingLook } from '../../utils/switching-look'
import { PaneSwitch } from '../header/pane-switch'
import { FullWidthSwitch } from './full-width-switch'
import { StudioAddTabMenu } from './studio-add-tab-menu'
import { StudioPaneTabs } from './studio-pane-tabs'

interface Props {
  tabs: StudioTabsState
  side: StudioSideState
  /** Under the tabs: the shown tab's page, a step picked in the chat, or what can be opened (`StudioTabBody`). */
  body: ReactNode
  /** At the strip's start while the tabs are the full width, the bar folded away with the chat: the sidebar's switch. */
  leading?: ReactNode
}

/** Beside the chat: the tabs open, closed from each and added from the "+", the switches that widen them over the chat
 *  and hide them at the strip's end, and what is under them, dimmed while the next chat is drawn. */
export function StudioPane({ tabs, side, body, leading }: Props) {
  const isSwitching = useTransitionPending()
  return (
    <Flex direction="column" h="full" w="full" minW={0} minH={0}>
      <Flex
        h={BAR_HEIGHT}
        flexShrink={0}
        align="center"
        gap="xs"
        px="sm"
        overflowX="auto"
        borderBottomWidth="1px"
        borderColor="border.subtle"
      >
        {side.side === 'full' && leading}
        <StudioPaneTabs tabs={tabs} />
        {tabs.addMenu.pages.length + tabs.addMenu.apps.length > 0 && <StudioAddTabMenu menu={tabs.addMenu} />}
        <Flex ml="auto" flexShrink={0} align="center" gap="2px">
          {!side.isPhone && <FullWidthSwitch side={side} />}
          <PaneSwitch side={side} />
        </Flex>
      </Flex>
      <Flex direction="column" flex={1} minH={0} {...switchingLook(isSwitching)}>
        {body}
      </Flex>
    </Flex>
  )
}
