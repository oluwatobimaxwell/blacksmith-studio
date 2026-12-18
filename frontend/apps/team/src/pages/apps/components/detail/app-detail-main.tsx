import { VStack } from '@chakra-ui/react'
import type { AppDetail } from '../../utils'
import { AppReach } from './app-reach'
import { AppTextSection } from './app-text-section'
import { AppVersions } from './app-versions'

/** The main column of an app's page: what it does, what is new, what it may reach, and its versions. A part the app
 *  says nothing of is left out. */
export function AppDetailMain({ app }: { app: AppDetail }) {
  return (
    <VStack align="stretch" spacing="xl" flex="999 1 560px" minW={0}>
      {app.about && <AppTextSection title="About" text={app.about} />}
      {app.releaseNotes && (
        <AppTextSection title={`What's new in ${app.version}`} aside={app.releasedAt} text={app.releaseNotes} />
      )}
      <AppReach hosts={app.reaches} />
      {app.versions.length > 0 && <AppVersions versions={app.versions} />}
    </VStack>
  )
}
