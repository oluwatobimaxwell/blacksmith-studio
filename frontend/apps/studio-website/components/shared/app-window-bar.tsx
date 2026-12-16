'use client'

import { Box, HStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'

const WINDOW_DOTS = 3

interface Props {
  /** The part of the studio the window shows. */
  title: string
}

/** The top of an app window: its three dots and its title. */
export function AppWindowBar({ title }: Props) {
  return (
    <HStack spacing="md" h="38px" px="md" borderBottomWidth="1px" borderColor="rgba(127,127,127,0.18)" flexShrink={0}>
      <HStack spacing="6px" aria-hidden>
        {Array.from({ length: WINDOW_DOTS }, (_, index) => (
          <Box key={index} boxSize="10px" borderRadius="full" bg="currentColor" opacity={0.28} />
        ))}
      </HStack>
      <Text fontSize="12.5px" color="inherit" opacity={0.7}>
        {title}
      </Text>
    </HStack>
  )
}
