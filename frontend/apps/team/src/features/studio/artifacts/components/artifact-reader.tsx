import type { ReactNode } from 'react'
import { Center } from '@chakra-ui/react'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import { EmptyState, Flex } from '@blacksmith/ui-kit'
import type { StudioArtifacts } from '../hooks/use-studio-artifacts'
import { ArtifactBar } from './artifact-bar'
import { WrittenArtifact } from './written-artifact'
import { ArtifactsIcon } from '@/features/docs/utils'

interface Props {
  projectId: string
  artifacts: StudioArtifacts
  /** At the end of its bar, such as bringing the list back. */
  barEnd?: ReactNode
}

/** Beside the list in the Artifacts tab: the artifact open, or, with none, the way to open one. */
export function ArtifactReader({ projectId, artifacts, barEnd }: Props) {
  const { opened } = artifacts
  return (
    <Flex direction="column" flex={1} minH={0}>
      {opened?.kind === 'doc' && (
        <WrittenArtifact
          key={opened.id}
          projectId={projectId}
          id={opened.id}
          onClose={artifacts.close}
          barEnd={barEnd}
        />
      )}
      {!opened && (
        <>
          <ArtifactBar title={ARTIFACT_WORDS.Docs} end={barEnd} />
          <Center flex={1} p="lg">
            <EmptyState
              icon={<ArtifactsIcon size={20} aria-hidden />}
              title={`Open ${ARTIFACT_WORDS.aDoc}`}
              description={`Pick one from the list to read it here, then add it to the chat to work from it.`}
            />
          </Center>
        </>
      )}
    </Flex>
  )
}
