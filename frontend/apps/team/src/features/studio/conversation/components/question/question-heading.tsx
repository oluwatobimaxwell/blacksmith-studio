import type { AskedItem } from '@blacksmith/common'
import { Badge, Flex, Text } from '@blacksmith/ui-kit'

/** The question on show, as its card's title: its short tag and its words. */
export function QuestionHeading({ item }: { item: AskedItem }) {
  return (
    <Flex align="baseline" gap="sm" wrap="wrap">
      {item.header && <Badge intent="neutral">{item.header}</Badge>}
      <Text as="span" fontSize="13.5px" color="ink" fontWeight={500}>
        {item.question}
      </Text>
    </Flex>
  )
}
