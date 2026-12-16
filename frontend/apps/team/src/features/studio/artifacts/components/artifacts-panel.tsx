import { MessagesSquare } from 'lucide-react'
import { Center, HStack } from '@chakra-ui/react'
import { ARTIFACT_WORDS, DocsActions } from '@blacksmith/common/docs-screen'
import { Spinner } from '@blacksmith/ui-kit'
import { DocsSidebarLists, DocsViewItems } from '@/features/docs/components'
import { useNewArtifactChoices } from '@/features/docs/hooks'
import { docKey } from '../utils/artifact-key'
import {
  InnerSidebarItem,
  InnerSidebarNote,
  InnerSidebarPanel,
  InnerSidebarSection,
  InnerSidebarToggle,
  SUB_BAR_HEIGHT,
} from '@/shared/components/studio-frame'
import type { StudioArtifacts } from '../hooks/use-studio-artifacts'
import { ChatArtifactsList } from './chat-artifacts-list'

interface Props {
  artifacts: StudioArtifacts
  /** Folds the list away, leaving the artifact open. */
  onFold: () => void
}

/** Beside the artifact open, as the Artifacts page's sidebar: every artifact or the unread ones, and this chat's, then
 *  the ones listed, by group, and those kept in the repository; each opens beside it and drags onto the chat. A new
 *  doc or page is made at once and opened here to be written, or files are uploaded, from its head. */
export function ArtifactsPanel({ artifacts, onFold }: Props) {
  const { tab } = artifacts
  const artifact = useNewArtifactChoices(artifacts.projectId, (docId) => artifacts.open(docKey(docId)))
  return (
    <InnerSidebarPanel
      headHeight={SUB_BAR_HEIGHT}
      title={ARTIFACT_WORDS.Docs}
      action={
        <HStack spacing="xs">
          <DocsActions
            onNew={() => artifact.create()}
            writeChoices={artifact.choices}
            onUpload={artifacts.uploads.add}
            isUploading={artifacts.uploads.isUploading}
            label="New"
            size="xs"
          />
          <InnerSidebarToggle
            isCollapsed={false}
            onToggle={onFold}
            side="right"
            label={`Hide the ${ARTIFACT_WORDS.docs}`}
          />
        </HStack>
      }
    >
      <InnerSidebarSection>
        <DocsViewItems views={artifacts.views} />
        <InnerSidebarItem
          to={() => artifacts.setTab('chat')}
          label="This chat"
          meta={String(artifacts.written.length + artifacts.handed.length)}
          icon={<MessagesSquare size={14} aria-hidden />}
          isActive={tab === 'chat'}
        />
      </InnerSidebarSection>
      {tab === 'chat' ? (
        <ChatArtifactsList
          written={artifacts.written}
          handed={artifacts.handed}
          openKey={artifacts.openKey}
          onOpen={artifacts.open}
          docsHref={artifacts.docsHref}
        />
      ) : artifacts.isLoading ? (
        <Center py="lg">
          <Spinner size="sm" />
        </Center>
      ) : artifacts.isEmpty ? (
        <InnerSidebarNote>{`No ${ARTIFACT_WORDS.docs} yet. Write, make or upload one from New.`}</InnerSidebarNote>
      ) : (
        <DocsSidebarLists groups={artifacts.groups} hrefOf={artifacts.hrefOf} />
      )}
    </InnerSidebarPanel>
  )
}
