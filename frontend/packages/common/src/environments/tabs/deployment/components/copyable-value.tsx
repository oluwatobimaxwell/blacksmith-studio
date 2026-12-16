import { HStack } from '@chakra-ui/react'
import { CopyButton, Text } from '@blacksmith/ui-kit'

/** A name, address or port in mono, whole however long, wrapping where it must, with a button to copy it. */
export function CopyableValue({ value }: { value: string }) {
  return (
    <HStack spacing="xs" align="flex-start" minW={0}>
      <Text variant="mono" fontSize="12.5px" color="ink" wordBreak="break-all" lineHeight="1.6">
        {value}
      </Text>
      <CopyButton value={value} label={`Copy ${value}`} isQuiet />
    </HStack>
  )
}
