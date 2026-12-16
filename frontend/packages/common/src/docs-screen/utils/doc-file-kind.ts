import { getAttachmentKind, type AttachmentKind } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { docAttachment } from './doc-attachment'

/** Kinds laid on a backdrop with room around them, as a picture or a player is; the rest fill their frame. */
const FRAMED: readonly AttachmentKind[] = ['image', 'video', 'audio']

/** How the viewer opens an uploaded doc's file: whether the page can show it in place (anything but a file the viewer
 *  has no reader for), and whether it sits framed with room around it. */
export function docFileKind(doc: ProjectDocument): {
  kind: AttachmentKind
  isShownInPlace: boolean
  isFramed: boolean
} {
  const kind = getAttachmentKind(docAttachment(doc))
  return { kind, isShownInPlace: kind !== 'other', isFramed: FRAMED.includes(kind) }
}
