import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { Heading, Text } from '@blacksmith/ui-kit'

interface EntranceHeadlineProps {
  /** Who this is from or with, above the label: an EM, a workspace. */
  lead?: ReactNode
  eyebrow: string
  title: string
  lede: ReactNode
}

/** The top of an entrance: who, what this is, and one line on it. */
export function EntranceHeadline({ lead, eyebrow, title, lede }: EntranceHeadlineProps) {
  return (
    <Flex direction="column" align="flex-start" gap="md">
      {lead}
      <Text variant="eyebrow" color="accent.text" noOfLines={1}>
        {eyebrow}
      </Text>
      <Heading as="h1" fontSize={{ base: '26px', md: '34px' }} lineHeight="1.15" letterSpacing="-0.02em" maxW="24ch">
        {title}
      </Heading>
      <Text fontSize="15px" color="ink.muted" lineHeight="1.7" maxW="56ch">
        {lede}
      </Text>
    </Flex>
  )
}
