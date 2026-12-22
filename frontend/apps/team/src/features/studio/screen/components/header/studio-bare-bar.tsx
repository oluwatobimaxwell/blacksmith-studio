import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { BAR_HEIGHT } from '@/shared/components/studio-frame'

interface Props {
  /** At the left: what reopens the chats while they are folded away. */
  leading?: ReactNode
  /** At the right: the project's notifications. */
  trailing?: ReactNode
}

/** Over a chat where nothing has been said yet: no title, status or switches, only what reopens the chats while they
 *  are folded away and the project's notifications. */
export function StudioBareBar({ leading, trailing }: Props) {
  return (
    <Flex h={BAR_HEIGHT} flexShrink={0} align="center" px={{ base: 'xs', md: 'md' }}>
      {leading}
      <Flex flex={1} justify="flex-end">
        {trailing}
      </Flex>
    </Flex>
  )
}
