import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  title: string
  count: number
}

/** A drawer group's heading, with how many rows sit under it. */
export function SectionHeading({ title, count }: Props) {
  return (
    <Flex align="baseline" gap="xs">
      <Text variant="eyebrow">{title}</Text>
      <Text fontFamily="mono" fontSize="11px" color="ink.faint">
        {count}
      </Text>
    </Flex>
  )
}
