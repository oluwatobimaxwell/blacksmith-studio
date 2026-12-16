import { Box, HStack } from '@chakra-ui/react'
import { Alert } from '../../../atoms/alert'

interface ErrorBannerProps {
  message: string
  onRetry?: () => void
}

/**
 * Passive error banner pinned at the top of the thread. Carries an
 * optional "Retry now" affordance the parent wires for transient
 * failures (lost socket, send rejected, etc.).
 */
export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <HStack align="flex-start" gap="sm">
      <Box flex={1}>
        <Alert intent="danger" title="Connection lost">
          {message}
        </Alert>
      </Box>
      {onRetry && (
        <Box
          as="button"
          type="button"
          onClick={onRetry}
          fontWeight={600}
          fontSize="12px"
          color="danger"
          bg="transparent"
          border="1px solid"
          borderColor="danger.line"
          borderRadius="sm"
          px="10px"
          py="6px"
          cursor="pointer"
          flexShrink={0}
          mt="2px"
        >
          Retry now
        </Box>
      )}
    </HStack>
  )
}
