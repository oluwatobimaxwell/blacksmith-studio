import type { ReactNode } from 'react'
import { Box, Grid, VStack } from '@chakra-ui/react'
import { SidePanelFrame, type SidePanel } from '../side-panel-frame'
import { DocumentContentsMenu } from './components/document-contents-menu'
import { DOCUMENT_HEADER_HEIGHT, DocumentHeader } from './components/document-header'
import { DocumentOutline } from './components/document-outline'
import { DocumentContext } from './context'
import type { DocumentSections } from './hooks/use-document-sections'
import { useLeaveGuard } from './hooks/use-leave-guard'
import { useSaveShortcut } from './hooks/use-save-shortcut'
import { DocumentPresenceFrame } from './components/document-presence-frame'
import type { DocumentOutlineItem, DocumentPresence, DocumentSaveState } from './types'

export interface DocumentEditorProps {
  /** From `useDocumentSections`, held by the caller so it can bring a section up itself. */
  sections: DocumentSections
  /** Where the document lives, before its name in the header: "Sprints". */
  eyebrow: string
  /** The document's name as it reads now, for the header. */
  name: string
  /** Every section, in the order they appear. */
  outline: DocumentOutlineItem[]
  /** Above everything: the document's title, written in place. */
  heading?: ReactNode
  /** Under the title: the document's facts, as `DocumentProperties`. */
  properties?: ReactNode
  /** A line about the document as a whole, under the header, as a `DocumentNotice`. */
  notice?: ReactNode
  /** Where the document stands against what is saved. Unsaved, leaving the tab asks first. */
  status?: DocumentSaveState
  /** What ⌘S or Ctrl+S does; nothing is bound without it. */
  onSave?: () => void
  /** Save, publish and the like, in the header. */
  actions?: ReactNode
  onClose?: () => void
  closeHint?: string
  /** A panel beside the whole document, header to bottom. */
  sidePanel?: SidePanel
  /** Floating over the page under its header, such as the way to ask its teammate while the side panel is closed. */
  floating?: ReactNode
  /** Someone else writing in the document now, marked where they are writing. */
  presence?: DocumentPresence
  /** The document's `DocumentSection`s. */
  children: ReactNode
}

/**
 * A full-window document to write something in, laid out as an editor: a quiet title bar with where the document is
 * and whether it is saved, one page that scrolls, made of sections, and a contents rail beside it that marks the
 * section being read and whether each is written. Narrow screens fold the rail into the header.
 */
export function DocumentEditor({
  sections,
  eyebrow,
  name,
  outline,
  heading,
  properties,
  notice,
  status,
  onSave,
  actions,
  onClose,
  closeHint,
  sidePanel,
  floating,
  presence,
  children,
}: DocumentEditorProps) {
  useSaveShortcut(onSave)
  useLeaveGuard(status === 'unsaved')
  return (
    <SidePanelFrame panel={sidePanel} headerHeight={DOCUMENT_HEADER_HEIGHT}>
      {(hasPanel) => (
        <Box display="flex" flexDirection="column" h={hasPanel ? 'full' : '100dvh'} bg="surface.canvas" color="ink">
          <DocumentHeader
            eyebrow={eyebrow}
            name={name}
            status={status}
            tools={<DocumentContentsMenu items={outline} activeId={sections.activeId} onSelect={sections.scrollTo} />}
            actions={actions}
            onClose={onClose}
            closeHint={closeHint}
          />
          {notice}
          <Box position="relative" flex={1} minH={0}>
            <Box ref={sections.scrollRef} h="full" minW={0} minH={0} overflowY="auto">
              <Grid
                templateColumns={{ base: 'minmax(0, 1fr)', lg: '200px minmax(0, 720px) 200px' }}
                justifyContent="center"
                columnGap="xxl"
                px={{ base: 'md', md: 'xl' }}
                pt={{ base: 'xl', md: 'xxxl' }}
              >
                <Box display={{ base: 'none', lg: 'block' }}>
                  <Box position="sticky" top="lg">
                    <DocumentOutline items={outline} activeId={sections.activeId} onSelect={sections.scrollTo} />
                  </Box>
                </Box>
                <DocumentContext.Provider value={{ register: sections.register, presence }}>
                  <VStack as="article" align="stretch" spacing="xxl" pb="xxxxl" minW={0}>
                    {(heading || properties) && (
                      <DocumentPresenceFrame presence={presence?.sectionId === 'heading' ? presence : undefined}>
                        {heading}
                        {properties}
                      </DocumentPresenceFrame>
                    )}
                    {children}
                  </VStack>
                </DocumentContext.Provider>
              </Grid>
            </Box>
            {floating}
          </Box>
        </Box>
      )}
    </SidePanelFrame>
  )
}
