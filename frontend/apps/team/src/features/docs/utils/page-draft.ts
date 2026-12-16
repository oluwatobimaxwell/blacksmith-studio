import { DocumentFormatEnum } from '@blacksmith/api'
import type { ArtifactDraftCodec } from './artifact-draft'

/** What the writing page edits of a page: its HTML, which it keeps as a file in storage, in place of a doc's body. */
export interface PageDraft {
  title: string
  summary: string
  html: string
}

const EMPTY_PAGE_DRAFT: PageDraft = { title: '', summary: '', html: '' }

export const PAGE_DRAFT: ArtifactDraftCodec<PageDraft> = {
  format: DocumentFormatEnum.PAGE,
  empty: EMPTY_PAGE_DRAFT,
  file: { name: 'page.html' },
  of: (doc, fileText) =>
    doc ? { title: doc.title, summary: doc.summary ?? '', html: fileText ?? '' } : EMPTY_PAGE_DRAFT,
  same: (a, b) => a.title === b.title && a.summary === b.summary && a.html === b.html,
  toSave: ({ title, summary, html }, saved) => ({ title, summary, ...(html !== saved?.html && { fileText: html }) }),
}
