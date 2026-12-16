import type { DesignNote } from '@blacksmith/api'
import { screenWidthLabel } from '@/shared/utils/screen-widths'
import { pagePath } from './page-path'

/** Where a note was seen, as its card says it: the page's path and the width, whichever it has. */
export function designNoteWhere(note: Pick<DesignNote, 'page_url' | 'width'>): string {
  return [note.page_url && pagePath(note.page_url), screenWidthLabel(note.width)].filter(Boolean).join(' · ')
}
