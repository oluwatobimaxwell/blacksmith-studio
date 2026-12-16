import { Box } from '@chakra-ui/react'
import { FileText } from 'lucide-react'
import { AttachmentViewerBody, Button, EmptyState, type AttachmentKind } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { docAttachment } from '../../utils'

interface Props {
  doc: ProjectDocument
  kind: AttachmentKind
  isShownInPlace: boolean
  /** A picture or a player, set on the backdrop with room around it. */
  isFramed: boolean
  onFullScreen: () => void
  /** Takes the whole of what holds it, edge to edge, as the only thing in a view, rather than a framed block on a
   *  page. */
  isFilling?: boolean
}

/** The file itself, in place when the viewer can read it (a PDF, a Word document, a spreadsheet, text, a picture or a
 *  recording), and otherwise as a way to open it. */
export function DocFilePreview({ doc, kind, isShownInPlace, isFramed, onFullScreen, isFilling = false }: Props) {
  const frame = isFilling
    ? { h: 'full' }
    : {
        h: isShownInPlace ? { base: '60vh', md: '78vh' } : undefined,
        borderWidth: '1px',
        borderColor: 'border.subtle',
        borderRadius: 'xl',
      }
  return (
    <Box
      {...frame}
      display="flex"
      alignItems="center"
      justifyContent="center"
      bg="surface.subtle"
      overflow="hidden"
      p={isFramed ? 'lg' : 0}
    >
      {isShownInPlace ? (
        <AttachmentViewerBody attachment={docAttachment(doc)} kind={kind} />
      ) : (
        <EmptyState
          icon={<FileText />}
          title={doc.original_name}
          description="Open it in the viewer to read it here, or download a copy."
          action={
            <Button variant="secondary" size="sm" onClick={onFullScreen}>
              Open in viewer
            </Button>
          }
        />
      )}
    </Box>
  )
}
