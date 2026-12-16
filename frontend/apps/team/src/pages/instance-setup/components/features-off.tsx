import { Flex, Text } from '@blacksmith/ui-kit'

/** What the instance will run without, and why. */
export function FeaturesOff({ lines }: { lines: string[] }) {
  if (!lines.length) return null
  return (
    <Flex direction="column" gap="xs">
      <Text variant="eyebrow">Turned off for now</Text>
      {lines.map((line) => (
        <Text key={line} variant="muted">
          {line}
        </Text>
      ))}
    </Flex>
  )
}
