import { Flex, Text } from '@blacksmith/ui-kit'
import { Kbd } from '@/shared/components/kbd'

interface Props {
  keys: readonly string[]
  label: string
}

/** A key, or keys, and what they do, as a picker's foot lists them. */
export function KeyHint({ keys, label }: Props) {
  return (
    <Flex align="center" gap="xs">
      {keys.map((key) => (
        <Kbd key={key}>{key}</Kbd>
      ))}
      <Text as="span" fontSize="11px" color="ink.faint">
        {label}
      </Text>
    </Flex>
  )
}
