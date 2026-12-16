import { describe, expect, it } from 'vitest'
import type { ProjectDocument } from '@blacksmith/api'
import { DOC_DRAFT, type DocDraft } from '../doc-draft'

const BLOCKS = [{ id: 'b-1', type: 'paragraph', props: {}, content: [], children: [] }] as unknown as DocDraft['blocks']
const written = {
  title: 'Rota',
  summary: null,
  body: 'Mon: Ada',
  content: { blocks: BLOCKS },
  content_origin: 'native',
} as unknown as ProjectDocument
const fromAgent = { ...written, content: {}, content_origin: 'agent' } as unknown as ProjectDocument

describe('DOC_DRAFT', () => {
  it("should read a doc's blocks only when the editor wrote them", () => {
    expect(DOC_DRAFT.of(written)).toEqual({ title: 'Rota', summary: '', body: 'Mon: Ada', blocks: BLOCKS })
    expect(DOC_DRAFT.of(fromAgent).blocks).toBeNull()
    expect(DOC_DRAFT.of(undefined)).toEqual(DOC_DRAFT.empty)
  })

  it('should send the blocks with their markdown, and markdown alone while there are none', () => {
    expect(DOC_DRAFT.toSave(DOC_DRAFT.of(written), undefined)).toEqual({
      title: 'Rota',
      summary: '',
      body: 'Mon: Ada',
      content: { blocks: BLOCKS },
    })
    expect(DOC_DRAFT.toSave(DOC_DRAFT.of(fromAgent), undefined)).toEqual({
      title: 'Rota',
      summary: '',
      body: 'Mon: Ada',
    })
  })

  it('should tell drafts apart by their blocks, not by which copy of them they hold', () => {
    const draft = DOC_DRAFT.of(written)

    expect(DOC_DRAFT.same(draft, { ...draft, blocks: structuredClone(BLOCKS!) })).toBe(true)
    expect(DOC_DRAFT.same(draft, { ...draft, blocks: [] })).toBe(false)
  })
})
