import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, FileQuestion, RefreshCw } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { Button, EmptyState, Text } from '@blacksmith/ui-kit'
import { isStaleBundleError } from '@/shared/utils'
import { BRAND_NAME } from '@/shared/brand'

/**
 * What a route shows when it cannot render.
 *
 * Three different things go wrong here and they are not the reader's
 * problem in the same way, so they do not get the same screen.
 *
 * A tab open across a deploy is the common one and the least
 * alarming: the code it is holding refers to files the deploy
 * replaced, so the first lazily-loaded route it reaches fails to
 * load. Nothing is broken and nothing was lost — the reader is a
 * refresh behind, and saying "something went wrong" over a bug that
 * does not exist teaches them to distrust the app.
 *
 * A thrown response — a 404, a 403 — is the router answering, and the
 * status is the most useful thing on the screen.
 *
 * Anything else is ours. It says so, offers the way back and the
 * reload, and shows the message underneath for the person who is
 * about to report it.
 */
export function RouteErrorBoundary() {
  const error = useRouteError()
  const navigate = useNavigate()
  const reload = () => window.location.reload()

  if (isStaleBundleError(error)) {
    return (
      <Screen>
        <EmptyState
          icon={<RefreshCw size={28} aria-hidden />}
          title={`There's a newer version of ${BRAND_NAME}`}
          description="This tab has been open since before the last update, so part of the app is no longer there to load. Reload to pick up the new one."
          action={
            <Button variant="primary" onClick={reload}>
              Reload the page
            </Button>
          }
        />
      </Screen>
    )
  }

  if (isRouteErrorResponse(error)) {
    return (
      <Screen>
        <EmptyState
          icon={<FileQuestion size={28} aria-hidden />}
          title={`${error.status} · ${error.statusText}`}
          description="That address didn't lead anywhere we could show you."
          action={
            <Button variant="secondary" leftIcon={<ArrowLeft size={15} aria-hidden />} onClick={() => navigate(-1)}>
              Go back
            </Button>
          }
        />
      </Screen>
    )
  }

  return (
    <Screen>
      <EmptyState
        icon={<AlertTriangle size={28} aria-hidden />}
        title="Something went wrong"
        description="This one is on us. Going back usually works; reloading is the next thing to try."
        action={
          <Flex align="center" gap="sm" justify="center" wrap="wrap">
            <Button variant="secondary" leftIcon={<ArrowLeft size={15} aria-hidden />} onClick={() => navigate(-1)}>
              Go back
            </Button>
            <Button variant="primary" leftIcon={<RefreshCw size={15} aria-hidden />} onClick={reload}>
              Reload the page
            </Button>
          </Flex>
        }
      />
      {error instanceof Error && error.message && (
        // For the person about to describe this to us. Quiet, because
        // it is evidence rather than an explanation.
        <Text variant="mono" fontSize="11.5px" color="ink.faint" textAlign="center" maxW="520px" mx="auto" px="lg">
          {error.message}
        </Text>
      )}
    </Screen>
  )
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <Flex direction="column" justify="center" align="center" gap="md" minH="100dvh" w="full" bg="surface.page">
      {children}
    </Flex>
  )
}
