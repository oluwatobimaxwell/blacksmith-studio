import { VStack } from '@chakra-ui/react'
import { Plug } from 'lucide-react'
import { Alert, Button, type ButtonProps } from '@blacksmith/ui-kit'
import { useGithubOAuthPopup } from '../github'

interface ConnectGithubButtonProps {
  /** "Reconnect GitHub" once a token has been revoked. */
  label?: string
  size?: ButtonProps['size']
  /** Show why the popup failed. Off where the button sits in a row
   *  and an alert would break the layout. */
  showError?: boolean
  /** Once GitHub says the connection went through. */
  onConnected?: () => void
}

/**
 * Starts the GitHub OAuth popup.
 *
 * The same button had been written out four times, and the copies had
 * already drifted on whether they swallow the rejection or set a
 * loading label. It owns its own popup because no caller needs the
 * connection state for anything else.
 */
export function ConnectGithubButton({
  label = 'Connect GitHub',
  size = 'sm',
  showError = false,
  onConnected,
}: ConnectGithubButtonProps) {
  const popup = useGithubOAuthPopup(onConnected)

  const button = (
    <Button
      variant="primary"
      size={size}
      leftIcon={<Plug size={13} aria-hidden />}
      isLoading={popup.isConnecting}
      loadingText="Connecting…"
      // A failure shows through `errorMessage`.
      onClick={popup.start}
    >
      {label}
    </Button>
  )

  if (!showError) return button

  return (
    <VStack align="stretch" spacing="sm">
      {popup.errorMessage && (
        <Alert intent="danger" title="Couldn't connect">
          {popup.errorMessage}
        </Alert>
      )}
      {button}
    </VStack>
  )
}
