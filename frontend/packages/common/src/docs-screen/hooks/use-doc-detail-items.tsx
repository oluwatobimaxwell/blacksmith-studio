import { fileTypeOf, formatBytes, Text, type DescriptionListItem } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { DocByline } from '../components/detail/doc-byline'
import { formatRelativeTime } from '../utils'
import { isUploadedFile } from '../utils/is-uploaded-file'

/** A doc's facts, as the rows of its details panel; its type heads the panel instead. A row with nothing true to say
 *  is left out. */
export function useDocDetailItems(doc: ProjectDocument): DescriptionListItem[] {
  const items: DescriptionListItem[] = []
  const isUpload = isUploadedFile(doc)
  if (isUpload) {
    items.push({
      label: 'File',
      value: `${fileTypeOf(doc.original_name, doc.content_type).label} · ${formatBytes(doc.size)}`,
    })
    items.push({
      label: 'Name',
      value: (
        <Text as="span" fontSize="14px" wordBreak="break-word">
          {doc.original_name}
        </Text>
      ),
    })
  }
  if (doc.created_by || doc.created_by_agent_slug) {
    items.push({ label: isUpload ? 'Uploaded by' : 'Written by', value: <DocByline doc={doc} size="md" /> })
  }
  const created = formatRelativeTime(doc.created_at)
  const updated = formatRelativeTime(doc.updated_at)
  if (created) items.push({ label: 'Created', value: created })
  if (updated && doc.updated_at !== doc.created_at) items.push({ label: 'Last changed', value: updated })
  if (doc.sprint) items.push({ label: 'Reading for', value: doc.sprint.name || `Sprint ${doc.sprint.number}` })
  return items
}
