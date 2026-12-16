import { describe, expect, it } from 'vitest'
import type { ProjectDocument } from '@blacksmith/api'
import { docsSidebarGroups, docsSidebarViews } from '../docs-sidebar'

const doc = (id: string, kind: string, over: Partial<ProjectDocument> = {}) =>
  ({ id, kind, title: id, file_url: '', sprint: null, is_upcoming: false, is_read: true, ...over }) as ProjectDocument

describe('docsSidebarGroups', () => {
  it('should group artifacts by type, files last, foundation docs first among the docs in reading order', () => {
    const groups = docsSidebarGroups(
      [
        doc('booking', 'design_note'),
        doc('card', 'other', { format: 'page' } as Partial<ProjectDocument>),
        doc('plan', 'project_plan'),
        doc('summary', 'executive_summary'),
        doc('brief', 'other', { sprint: { id: 's', number: 6, name: 'Reports' }, is_upcoming: true }),
        doc('contract', 'reference', { file_url: '/f.pdf' }),
      ],
      (each) => `/docs/${each.id}`,
      (each) => each.id === 'plan',
    )

    expect(groups.map((group) => [group.title, group.rows.map((row) => row.doc.id)])).toEqual([
      ['Docs', ['summary', 'plan', 'booking', 'brief']],
      ['Pages', ['card']],
      ['Files', ['contract']],
    ])
    expect(groups[0]?.rows[3]?.meta).toBe('Sprint 6 · upcoming')
    expect(groups[0]?.rows.find((row) => row.isActive)?.doc.id).toBe('plan')
  })
})

describe('docsSidebarViews', () => {
  it('should mark the unread view when the list is narrowed to it', () => {
    const views = docsSidebarViews(3, 'unread', (view) => `/docs?show=${view}`)

    expect(views.map((view) => [view.label, view.isActive, view.meta])).toEqual([
      ['All artifacts', false, undefined],
      ['Unread', true, '3 artifacts'],
    ])
  })
})
