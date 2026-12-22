import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { BAR_HEIGHT } from '@/shared/components/studio-frame'

/** Over a chat where nothing has been said yet: no title, status or switches, only what reopens the chats while they
 *  are folded away. */
export function StudioBareBar({ leading }: { leading?: ReactNode }) {
  return (
    <Flex h={BAR_HEIGHT} flexShrink={0} align="center" px={{ base: 'xs', md: 'md' }}>
      {leading}
    </Flex>
  )
}
