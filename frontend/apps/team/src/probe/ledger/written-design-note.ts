import type { DesignNote, DesignNoteInputRequest } from '@blacksmith/api'
import { uploadedUrl } from '../uploaded'
import { probeParams } from '../probe-params'
import { personBrief } from './people'

/** A note as the server keeps it when the viewer writes one: its pictures from their uploads, open, written now. */
export function writtenDesignNote(input: DesignNoteInputRequest): DesignNote {
  const picture = uploadedUrl(input.picture_upload_id) || uploadedUrl(input.source_upload_id)
  return {
    id: `design-note-${crypto.randomUUID()}`,
    page_url: input.page_url ?? '',
    width: input.width ?? 'desktop',
    text: input.text,
    picture_url: picture,
    source_url: uploadedUrl(input.source_upload_id),
    drawing: input.drawing ?? null,
    element: input.element ?? null,
    author: personBrief(probeParams().viewer),
    state: 'open',
    moved_by: null,
    moved_at: null,
    created_at: new Date().toISOString(),
  }
}
