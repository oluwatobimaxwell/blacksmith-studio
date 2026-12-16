import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  tile: ReactNode
  title: string
  /** What it is, quietly at its end. */
  kind: ReactNode
  onOpen: () => void
}

/** Something to pick up again, as a line: its tile, its name, and what it is. */
export function LauncherRecentRow({ tile, title, kind, onOpen }: Props) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={onOpen}
      w="full"
      minW={0}
      align="center"
      gap="sm"
      px="sm"
      py="xs"
      textAlign="left"
      borderRadius="md"
      transition="background-color 0.12s ease"
      _hover={{ bg: 'surface.raised' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
    >
      {tile}
      <Text as="span" fontSize="13.5px" color="ink" flex={1} minW={0} noOfLines={1}>
        {title}
      </Text>
      {kind}
    </Flex>
  )
}
