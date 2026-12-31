import { Box } from '@chakra-ui/react'
import { DocumentSaveStatus } from '@blacksmith/common/document-editor'
import { useArtifactSaveState } from '@/stores'
import { enterMotion } from '@/shared/utils/enter-motion'

/** In an artifact's title bar: says so only when saving it failed, until a save works. Saving goes unsaid. */
export function ArtifactSaveStatus({ artifactId }: { artifactId: string }) {
  if (useArtifactSaveState(artifactId) !== 'error') return null
  return (
    <Box flexShrink={0} animation={enterMotion.appear}>
      <DocumentSaveStatus state="error" />
    </Box>
  )
}
