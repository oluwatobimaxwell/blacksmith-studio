import { Check, RotateCw } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Button, Flex, Spinner, Surface, Text } from '@blacksmith/ui-kit'
import type { ProvisioningTask } from '../utils'

interface TaskRowProps {
  task: ProvisioningTask
  /** Offered on a failed check. */
  onRetry?: () => void
  isRetrying?: boolean
}

export function TaskRow({ task, onRetry, isRetrying }: TaskRowProps) {
  const isFailed = task.state === 'failed'
  return (
    <Surface
      display="flex"
      alignItems="flex-start"
      gap="md"
      borderColor={isFailed ? 'danger.line' : undefined}
      borderRadius="lg"
      px="md"
      py="sm"
    >
      <Box mt="2px" flexShrink={0} color={task.state === 'done' ? 'accent.text' : 'ink.faint'}>
        {task.state === 'running' ? (
          <Spinner size="xs" />
        ) : task.state === 'done' ? (
          <Check size={15} strokeWidth={2.5} aria-hidden />
        ) : (
          <Box w="15px" h="15px" borderRadius="full" borderWidth="1px" borderColor="border" />
        )}
      </Box>
      <Flex direction="column" gap="2px" minW={0} flex={1}>
        <Text fontSize="13.5px" fontWeight={500} color="ink">
          {task.label}
        </Text>
        <Text variant="muted">{task.detail}</Text>
      </Flex>
      {isFailed && onRetry && (
        <Button
          variant="primary"
          size="sm"
          onClick={onRetry}
          isLoading={isRetrying}
          leftIcon={<RotateCw size={14} aria-hidden />}
        >
          Try again
        </Button>
      )}
    </Surface>
  )
}
