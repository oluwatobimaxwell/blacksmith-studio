import { Link, useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { HStack } from '@chakra-ui/react'
import { FileDropZone, Page, PageHeader, useDisclosure } from '@blacksmith/ui-kit'
import { useComposeIntent } from '../hooks/use-compose-intent'
import { useCurrentProject } from '../hooks/use-current-project'
import { useProjectLinks } from '../project-links'
import { SHELL_PAGE_FRAME } from '../shell-page'
import {
  DocEditorModal,
  DocGrid,
  DocList,
  DocsActions,
  DocsEmptyState,
  DocsNarrowedEmpty,
  DocsViewToggle,
  UpcomingDocs,
} from './components'
import { useDocsView, useDocUploads, useProjectDocsPage } from './hooks'
import { useDocWords } from './words'

interface Props {
  /** Shows the page's title and summary. Without them, its actions sit on the breadcrumb's row. */
  showHeader?: boolean
  /** Draws the empty state in a card. Off, it sits bare in the middle of the page. */
  isEmptyFramed?: boolean
  /** Lists a later sprint's reading, waiting for its sprint. */
  showUpcoming?: boolean
  /** Lets files be uploaded, or dropped on the page, as docs of their own. */
  canUpload?: boolean
  /** Offers New beside the list. Off where something beside the page offers it already, such as a sidebar. */
  showNew?: boolean
  /** Only what the reader has not read. */
  onlyUnread?: boolean
  /** Writes a new doc somewhere of the app's own, in place of the editor modal. */
  onNew?: () => void
  /** The page's own head in place of the screen's, given the screen's actions (the view toggle, and New unless
   *  `showNew` is off). */
  renderHeader?: (actions: ReactNode) => ReactNode
  /** Only artifacts of this type. */
  type?: string
  /** Beside the studio's sidebar: in the frame every page there shares, its list on the page with no card and its
   *  cards flat. Otherwise cards get the room a list does not. */
  isShellPage?: boolean
}

/** The project's documents: what is out now, and a later sprint's reading
 *  waiting for its sprint. */
export function DocsScreen({
  showHeader = true,
  isEmptyFramed = true,
  showUpcoming = true,
  canUpload = false,
  showNew = true,
  onlyUnread = false,
  onNew,
  renderHeader,
  type,
  isShellPage = false,
}: Props) {
  const { projectId, project } = useCurrentProject()
  const links = useProjectLinks()
  const navigate = useNavigate()
  const createModal = useDisclosure()
  const words = useDocWords()
  const startNew = onNew ?? createModal.onOpen
  useComposeIntent('doc', startNew)
  const { docs, upcoming, description, isLoading, isEmpty, errorMessage } = useProjectDocsPage({
    projectId,
    onlyUnread,
    type,
  })
  const isNarrowed = onlyUnread || !!type
  const uploads = useDocUploads(projectId)
  const [view, setView] = useDocsView()

  if (!projectId) return null

  const onUpload = canUpload ? uploads.add : undefined
  const actions = (
    <HStack spacing="xs">
      {!isEmpty && <DocsViewToggle value={view} onChange={setView} size={isShellPage ? 'sm' : 'md'} />}
      {showNew && <DocsActions onNew={startNew} onUpload={onUpload} isUploading={uploads.isUploading} />}
    </HStack>
  )
  const emptyState = isNarrowed ? (
    <DocsNarrowedEmpty onlyUnread={onlyUnread} type={type} isFramed={isEmptyFramed} />
  ) : (
    <DocsEmptyState onNew={startNew} onUpload={onUpload} isUploading={uploads.isUploading} isFramed={isEmptyFramed} />
  )

  return (
    <>
      <Page
        breadcrumbLinkAs={Link}
        breadcrumbItems={
          renderHeader ? undefined : [{ label: project?.name || 'Project', to: links.project }, { label: words.Docs }]
        }
        // Nothing at all, not merely none of what it is narrowed to, leaves the page to its empty state.
        isEmpty={isEmpty && !isNarrowed && !isEmptyFramed}
        breadcrumbActions={showHeader || renderHeader ? undefined : actions}
        // Cards want the room a list does not.
        size={view === 'grid' ? 'lg' : 'md'}
        {...(isShellPage && SHELL_PAGE_FRAME)}
        errorMessage={errorMessage ?? undefined}
        header={
          renderHeader ? (
            renderHeader(actions)
          ) : showHeader ? (
            <PageHeader eyebrow={words.Docs} title={words.heading} description={description} actions={actions} />
          ) : undefined
        }
      >
        <FileDropZone onFiles={uploads.add} isDisabled={!canUpload} label={`Drop to add as ${words.docs}`}>
          {view === 'grid' ? (
            <DocGrid docs={docs} isLoading={isLoading} emptyState={emptyState} isOnPage={isShellPage} />
          ) : (
            <DocList
              docs={docs}
              isLoading={isLoading}
              isEmptyFramed={isEmptyFramed}
              emptyState={emptyState}
              isOnPage={isShellPage}
            />
          )}
          {showUpcoming && <UpcomingDocs docs={upcoming} />}
        </FileDropZone>
      </Page>

      <DocEditorModal
        isOpen={createModal.isOpen}
        onClose={createModal.onClose}
        projectId={projectId}
        onSaved={(docId) => navigate(links.doc(docId))}
      />
    </>
  )
}
