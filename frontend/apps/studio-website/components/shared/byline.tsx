'use client'

import { HStack, type StackProps } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { Kicker } from './kicker'

export interface BylineProps extends StackProps {
  kicker: string
  facts: string[]
}

/** What something is, then a few facts about it, in one quiet line: "ENGINEERING · 2 December 2026 · 2 min read". */
export function Byline({ kicker, facts, ...rest }: BylineProps) {
  return (
    <HStack spacing="sm" fontSize="12.5px" color="ink.faint" whiteSpace="nowrap" {...rest}>
      <Kicker fontSize="12px">{kicker}</Kicker>
      {facts.map((fact) => (
        <Text as="span" key={fact} fontSize="inherit" color="inherit">
          <Text as="span" color="inherit" mr="sm" aria-hidden>
            ·
          </Text>
          {fact}
        </Text>
      ))}
    </HStack>
  )
}
