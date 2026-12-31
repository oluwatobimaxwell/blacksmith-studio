import { Flex, Spinner, Text } from '@blacksmith/ui-kit'

/** The session being set up: one muted line until the teammate can start answering. */
export function SetupLine() {
  return (
    <Flex align="center" gap="sm" color="ink.muted" role="status">
      <Spinner size="xs" thickness="1.5px" />
      <Text fontSize="12.5px" color="ink.muted">
        Setting up the sandbox…
      </Text>
    </Flex>
  )
}
