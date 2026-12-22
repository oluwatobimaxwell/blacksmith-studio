import { Download } from 'lucide-react'
import { Flex } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { DocBarButton } from './doc-bar-button'
import { isUploadedFile } from '../../utils/is-uploaded-file'
import { DocDetailsToggle } from '../details-panel/doc-details-toggle'

interface Props {
  doc: ProjectDocument
  details: { isOpen: boolean; toggle: () => void }
}

/** A doc's actions in the page's bar: downloading an uploaded one's file, and its details, where the rest is done. */
export function DocBarActions({ doc, details }: Props) {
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
    </Flex>
  )
}
