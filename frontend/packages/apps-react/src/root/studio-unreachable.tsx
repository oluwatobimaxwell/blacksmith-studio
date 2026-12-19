import { AppsUiProvider, Center, Text } from '@blacksmith/apps-ui'
import { systemColorMode } from './utils/system-color-mode'

/** What a screen shows when Studio refuses its connection: Studio's mode is unknown then, so it takes the system's. */
export function StudioUnreachable() {
  return (
    <AppsUiProvider colorMode={systemColorMode()}>
      <Center minH="100vh" p="lg">
        <Text variant="muted">This screen could not reach Studio. Close the tab and open it again.</Text>
      </Center>
    </AppsUiProvider>
  )
}
