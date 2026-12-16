'use client'

import { HStack, type StackProps } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { ArrowRight } from 'lucide-react'

/** The way into a post, at the foot of its card: its words, then an arrow that moves on as the card is pointed at. */
export function ReadMore({ children, ...rest }: StackProps) {
  return (
    <HStack
      spacing="xs"
      fontSize="15px"
      fontWeight={500}
      color="ink"
      transition="gap 200ms ease"
      _groupHover={{ gap: '10px' }}
      {...rest}
    >
      <Text as="span" fontSize="inherit" color="inherit">
        {children}
      </Text>
      <ArrowRight size={16} aria-hidden />
    </HStack>
  )
}
