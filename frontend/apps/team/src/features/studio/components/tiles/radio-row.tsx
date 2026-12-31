import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { ChatCardRow } from '@blacksmith/ui-kit'

interface Props {
  /** Pickable: the row is the radio's label, so a click anywhere on it picks. */
  isPickable: boolean
  isLit: boolean
  isFaded?: boolean
  align?: 'center' | 'flex-start'
  children: ReactNode
}

/** A radio row: in a card while it can be picked, with a faint wash on hover and when it is the one picked; settled,
 *  on a step's rail, rounded, with no hairline, its words in line with the rail's. */
export function RadioRow({ isPickable, isLit, isFaded = false, align = 'center', children }: Props) {
  if (!isPickable)
    return (
      <Flex
        align={align}
        gap="sm"
        borderRadius="md"
        px="sm"
        py="8px"
        ml="-8px"
        bg={isLit ? 'surface.subtle' : 'transparent'}
        opacity={isFaded ? 0.45 : 1}
      >
        {children}
      </Flex>
    )
  return (
    <ChatCardRow
      as="label"
      role="group"
      direction="row"
      align={align}
      gap="sm"
      bg={isLit ? 'surface.subtle' : 'transparent'}
      opacity={isFaded ? 0.45 : 1}
      cursor="pointer"
      transition="background 0.15s ease"
      _hover={{ bg: 'surface.subtle' }}
    >
      {children}
    </ChatCardRow>
  )
}
