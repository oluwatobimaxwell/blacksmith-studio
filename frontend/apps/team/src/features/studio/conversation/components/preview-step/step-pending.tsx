import { Flex, Spinner, Text } from '@blacksmith/ui-kit'

/** While the step has not answered yet. */
export function StepPending({ text }: { text: string }) {
  return (
    <Flex align="center" gap="sm" color="ink.muted">
      <Spinner size="xs" />
      <Text fontSize="13px" color="inherit">
        {text}
      </Text>
    </Flex>
  )
}
