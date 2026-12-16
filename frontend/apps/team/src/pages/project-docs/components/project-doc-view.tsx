import { useNavigate } from 'react-router-dom'
import { Flex } from '@chakra-ui/react'
import { HostedPanel, Text } from '@blacksmith/ui-kit'
import { ARTIFACT_WORDS, DocBarActions, DocDetailsPanel } from '@blacksmith/common/docs-screen'
import { StudioBarContent } from '@/shared/components/studio-frame'
import { ArtifactBarProvider, ArtifactBarSlot, ArtifactSaveStatus, DocPageBody, DocViewerFrame } from '@/features/docs'
import { useProjectDocPage } from '../hooks'

/** An artifact opened beside the sidebar: its title, a failed save, and its actions in the studio's bar, the artifact
 *  written in place, or its file edge to edge, under it, and its details in the panel on the right. */
export function ProjectDocView() {
  const navigate = useNavigate()
  const { doc, isLoading, errorMessage, details, docsHref } = useProjectDocPage()
  return (
    <ArtifactBarProvider>
      <Flex direction="column" h="full" minH={0}>
        <StudioBarContent
          title={doc?.title ?? ARTIFACT_WORDS.Document}
          actions={
            doc && (
              <>
                <ArtifactSaveStatus artifactId={doc.id} />
                <ArtifactBarSlot />
                <DocBarActions
                  doc={doc}
                  details={details}
                  onDeleted={() => navigate(docsHref, { replace: true })}
                  isEditedInPlace
                />
              </>
            )
          }
        />
        <DocViewerFrame>
          <DocPageBody doc={doc} isLoading={isLoading} errorMessage={errorMessage} />
        </DocViewerFrame>
        <HostedPanel
          isOpen={details.isOpen && !!doc}
          header={
            <Text fontSize="13px" fontWeight={600}>
              Details
            </Text>
          }
          onClose={details.close}
          width={{ base: '100%', md: '320px' }}
          persistWidthKey="doc:details-width"
        >
          {doc && <DocDetailsPanel doc={doc} />}
        </HostedPanel>
      </Flex>
    </ArtifactBarProvider>
  )
}
