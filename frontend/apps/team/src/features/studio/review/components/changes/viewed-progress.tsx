import { MeterBar } from '@blacksmith/common/meter-bar'
import { Flex, Text } from '@blacksmith/ui-kit'

/** How many of the changed files have been read: "3 of 8 viewed", with a bar that turns green once all are. */
export function ViewedProgress({ count, total }: { count: number; total: number }) {
  if (total === 0) return null
  const isDone = count === total
  const said = isDone ? `All ${total} viewed` : `${count} of ${total} viewed`
  return (
    <Flex direction="column" gap="4px" px="sm">
      <Text fontSize="11px" color={isDone ? 'success' : 'ink.faint'}>
        {said}
      </Text>
      <MeterBar percent={(count / total) * 100} label={said} height="3px" tone={isDone ? 'success' : 'accent'} />
    </Flex>
  )
}
