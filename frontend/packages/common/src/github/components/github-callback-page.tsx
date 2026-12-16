import { Box, VStack } from '@chakra-ui/react'
import { Spinner, Text } from '@blacksmith/ui-kit'
import { useGithubCallback } from '../hooks/use-github-callback'

/**
 * Headless page rendered inside the OAuth popup. Reads `?code` /
 * `?state` from the URL, finishes the handshake with the backend,
 * broadcasts the outcome to the opener via `postMessage`, then
 * closes itself.
 *
 * The visible chrome is just a fallback for the half-second between
 * popup mount and `window.close()` — and a readable error frame if
 * something goes wrong (popup blocker, dropped `state`, etc.).
 */
export function GithubCallbackPage() {
  const { status, message } = useGithubCallback()
  return (
    <Box minH="screen" bg="surface.canvas" display="grid" placeItems="center">
      <VStack spacing="md" textAlign="center" px="xl">
        {status === 'error' ? (
          <>
            <Text fontSize="lg" fontWeight={600} color="ink">
              GitHub connection failed
            </Text>
            <Text fontSize="sm" color="ink.muted">
              {message}
            </Text>
          </>
        ) : (
          <>
            <Spinner color="accent" />
            <Text fontSize="sm" color="ink.muted">
              {message}
            </Text>
          </>
        )}
      </VStack>
    </Box>
  )
}
