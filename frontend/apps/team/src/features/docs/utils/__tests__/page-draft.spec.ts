import { describe, expect, it } from 'vitest'
import type { ProjectDocument } from '@blacksmith/api'
import { PAGE_DRAFT } from '../page-draft'

const page = { title: 'Rota', summary: null } as unknown as ProjectDocument

describe('PAGE_DRAFT', () => {
  it("should read a page into a draft from its file's text", () => {
    expect(PAGE_DRAFT.of(page, '<h1>Rota</h1>')).toEqual({ title: 'Rota', summary: '', html: '<h1>Rota</h1>' })
    expect(PAGE_DRAFT.of(page).html).toBe('')
    expect(PAGE_DRAFT.of(undefined)).toEqual(PAGE_DRAFT.empty)
  })

  it('should send the HTML to put in storage only when it changed', () => {
    const saved = PAGE_DRAFT.of(page, '<h1>Rota</h1>')

    expect(PAGE_DRAFT.toSave({ ...saved, title: 'Rota 2' }, saved)).toEqual({ title: 'Rota 2', summary: '' })
    expect(PAGE_DRAFT.toSave({ ...saved, html: '<p>x</p>' }, saved)).toEqual({
      title: 'Rota',
      summary: '',
      fileText: '<p>x</p>',
    })
    expect(PAGE_DRAFT.toSave(saved, undefined)).toEqual({ title: 'Rota', summary: '', fileText: '<h1>Rota</h1>' })
  })

  it('should tell a changed page', () => {
    const saved = PAGE_DRAFT.of(page, '<h1>Rota</h1>')

    expect(PAGE_DRAFT.same(saved, { ...saved, html: '<p>x</p>' })).toBe(false)
  })
})
