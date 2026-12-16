import { useState, type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex } from '../../atoms'
import { ModalShell } from '../modal-shell'
import { FileViewerBody } from './file-viewer-body'
import { FileViewerHeader } from './file-viewer-header'
import { fileNameFromUrl } from './utils'

export interface FileViewerProps {
  isOpen: boolean
  onClose: () => void
  /** The file's address. PDFs and images are shown in place; anything else offers its own tab. */
  url: string
  /** What the bar calls it. Defaults to the name in its address. */
  name?: string
  /** Beside the name, such as a "Verified" badge. */
  meta?: ReactNode
  /** Under the file, such as a question about it and the answers to it. */
  footer?: ReactNode
}

/**
 * A file, read in a big modal without leaving the page: a bar with its
 * name and a way to open it in its own tab, over the file itself. It
 * opens filling the screen and can be made smaller from `md` up.
 *
 * ```tsx
 * <FileViewer isOpen={isOpen} onClose={onClose} url={cvUrl} name="Resume" />
 * ```
 */
export function FileViewer({ isOpen, onClose, url, name, meta, footer }: FileViewerProps) {
  const [isFullScreen, setFullScreen] = useState(true)
  const title = name || fileNameFromUrl(url) || 'File'
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      maxW="1080px"
      height="90vh"
      isFullScreen={isFullScreen}
      onToggleFullScreen={() => setFullScreen(!isFullScreen)}
    >
      <Flex direction="column" h="full">
        <FileViewerHeader name={title} url={url} meta={meta} />
        <FileViewerBody name={title} url={url} />
        {footer && (
          <Box px="lg" py="md" borderTop="1px solid" borderColor="border.subtle" flexShrink={0}>
            {footer}
          </Box>
        )}
      </Flex>
    </ModalShell>
  )
}
