import { Button, Center, EmptyState, ErrorDetails, VStack } from '@blacksmith/apps-ui'
import { screenErrorOf } from '@blacksmith/apps-sdk/protocol'
import type { ScreenErrorPageProps } from './screen-error-page-props'

/** The page a screen shows when one of its pages throws, unless the app gives its own: that it went wrong, what was
 *  thrown, and a way to try again. */
export function ScreenErrorPage({ error, retry }: ScreenErrorPageProps) {
  const thrown = screenErrorOf(error, true)
  return (
    <Center minH="100vh" p="lg">
      <VStack spacing="md" maxW="440px" w="full">
        <EmptyState
          py={0}
          title="This page ran into a problem"
          description="Try again, and if it keeps happening, the error below says what went wrong."
          action={
            <Button variant="secondary" size="sm" onClick={retry}>
              Try again
            </Button>
          }
        />
        <ErrorDetails message={thrown.message} stack={thrown.stack} />
      </VStack>
    </Center>
  )
}
