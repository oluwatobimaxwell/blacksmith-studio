import { VStack } from '@chakra-ui/react'
import { Heading, Surface } from '@blacksmith/ui-kit'
import type { AppVersionLine } from '../../utils'
import { AppVersionRow } from './app-version-row'

/** Every version uploaded of the app, newest first, the one running marked. */
export function AppVersions({ versions }: { versions: readonly AppVersionLine[] }) {
  return (
    <VStack as="section" align="stretch" spacing="sm">
      <Heading size="sm">Versions</Heading>
      <Surface tone="paper" size="xs" p={0} borderRadius="lg" overflow="hidden">
        {versions.map((line, index) => (
          <AppVersionRow key={line.version} line={line} isLast={index === versions.length - 1} />
        ))}
      </Surface>
    </VStack>
  )
}
