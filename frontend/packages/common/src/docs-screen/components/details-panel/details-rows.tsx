import { Flex, Text, type DescriptionListItem } from '@blacksmith/ui-kit'

/** A doc's facts, a row each: what it is on the left, quiet, and its value on the right, as long as it needs. */
export function DetailsRows({ items }: { items: DescriptionListItem[] }) {
  return (
    <Flex direction="column" as="dl">
      {items.map((item, index) => (
        <Flex
          key={index}
          align="baseline"
          justify="space-between"
          gap="md"
          py="7px"
          borderBottomWidth="1px"
          borderColor="border.subtle"
          _last={{ borderBottomWidth: 0 }}
        >
          <Text as="dt" fontSize="12.5px" color="ink.faint" flexShrink={0}>
            {item.label}
          </Text>
          <Text as="dd" fontSize="13px" color="ink" textAlign="right" minW={0} wordBreak="break-word">
            {item.value}
          </Text>
        </Flex>
      ))}
    </Flex>
  )
}
