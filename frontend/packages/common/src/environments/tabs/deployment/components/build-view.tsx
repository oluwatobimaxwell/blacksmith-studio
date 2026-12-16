import { Box, VStack } from '@chakra-ui/react'
import { Alert, Text } from '@blacksmith/ui-kit'
import type { BuildLogModel } from '../hooks/use-build-log'
import { FailureAlert } from '../../../../failure-alert'
import { BuildLogCard } from './build-log-card'

interface Props {
  tab: BuildLogModel
  /** The page's head already says who stopped it or why it failed: only the log, then. */
  isHeaded?: boolean
}

/** The deploy as it was built: who stopped it or why it failed, then its whole log. */
export function BuildView({ tab, isHeaded = false }: Props) {
  const { deployment } = tab
  if (!deployment) return null
  return (
    <VStack align="stretch" spacing="lg">
      {!isHeaded && deployment.state === 'stopped' && (
        <Alert intent="info" title="Stopped">
          {deployment.error}
        </Alert>
      )}
      {!isHeaded && deployment.state === 'failed' && deployment.error && (
        <FailureAlert copied={tab.failure}>
          <VStack align="stretch" spacing="sm" w="full">
            <Text fontSize="13px" color="inherit">
              {deployment.error}
            </Text>
            {tab.errors.length > 0 && (
              <Box bg="surface.canvas" borderRadius="md" px="md" py="sm" overflowX="auto">
                {tab.errors.map((line, index) => (
                  <Text
                    key={index}
                    fontFamily="mono"
                    fontSize="12px"
                    color="danger"
                    whiteSpace="pre-wrap"
                    wordBreak="break-word"
                  >
                    {line}
                  </Text>
                ))}
              </Box>
            )}
          </VStack>
        </FailureAlert>
      )}
      <BuildLogCard log={tab.log} isRunning={tab.isRunning} source={tab.logSource} />
    </VStack>
  )
}
