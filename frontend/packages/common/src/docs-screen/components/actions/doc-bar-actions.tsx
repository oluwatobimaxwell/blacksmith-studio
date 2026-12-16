import { Download } from 'lucide-react'
import { Flex } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { DocBarButton } from './doc-bar-button'
import { isUploadedFile } from '../../utils/is-uploaded-file'
import { DocDetailsToggle } from '../details-panel/doc-details-toggle'
import { DocOptionsMenu } from './doc-options-menu'

interface Props {
  doc: ProjectDocument
  onDeleted: () => void
  /** Opens a written doc to edit somewhere of the app's own, in place of the editor modal. */
  onEdit?: () => void
  /** Written docs are edited where they are read: the menu offers no way to edit one. */
  isEditedInPlace?: boolean
  details: { isOpen: boolean; toggle: () => void }
}

/** A doc's actions in the page's bar: downloading an uploaded one's file, its details, and the rest behind its
 *  overflow. */
export function DocBarActions({ doc, onDeleted, onEdit, isEditedInPlace, details }: Props) {
  return (
    <Flex align="center" gap="xs">
      {isUploadedFile(doc) && (
        <DocBarButton
          as="a"
          href={doc.file_url}
          download={doc.original_name}
          target="_blank"
          rel="noopener noreferrer"
          label="Download"
          icon={<Download size={15} aria-hidden />}
        />
      )}
      <DocDetailsToggle isOpen={details.isOpen} onToggle={details.toggle} />
      <DocOptionsMenu doc={doc} onDeleted={onDeleted} onEdit={onEdit} isEditedInPlace={isEditedInPlace} size="sm" />
    </Flex>
  )
}
