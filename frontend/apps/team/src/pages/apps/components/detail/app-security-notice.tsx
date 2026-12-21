import { Alert, Text } from '@blacksmith/ui-kit'

/** On an app's page, for whoever can upload it, while the version it runs was built before Studio signed its calls. */
export function AppSecurityNotice() {
  return (
    <Alert intent="warning" borderRadius="lg" py="sm">
      <Text fontSize="13px" color="ink">
        Upload again to update its security. This version was built before Studio signed the calls it sends an app, so
        its server doesn't check that they come from Studio. Build it with the latest SDK and upload it.
      </Text>
    </Alert>
  )
}
