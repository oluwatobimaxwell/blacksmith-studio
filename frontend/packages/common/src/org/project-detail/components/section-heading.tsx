import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  description: string
  actions?: React.ReactNode
}

/** One-line framing above a panel's list, with room for its controls. */
export function SectionHeading({ description, actions }: Props) {
  return (
    <Flex justify="space-between" align="center" gap="md" minH="28px">
      <Text variant="muted" fontSize="12px" noOfLines={1}>
        {description}
      </Text>
      {actions && <Flex flexShrink={0}>{actions}</Flex>}
    </Flex>
  )
}
