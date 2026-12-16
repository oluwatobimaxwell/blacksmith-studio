import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { useAgentToast } from '../hooks/use-agent-toast'

/** A quiet line above the tools when the agent is done, saying how many items it touched. */
export function AgentToast() {
  const toast = useAgentToast()
  if (!toast) return null
  return (
    <Box
      className="agent-appear"
      position="absolute"
      bottom="72px"
      left="50%"
      transform="translateX(-50%)"
      bg="chakra-body-bg"
      borderWidth="1px"
      borderRadius="md"
      shadow="sm"
      px="sm"
      py="xs"
    >
      <Text variant="muted" fontSize="sm">
        {toast}
      </Text>
    </Box>
  )
}
