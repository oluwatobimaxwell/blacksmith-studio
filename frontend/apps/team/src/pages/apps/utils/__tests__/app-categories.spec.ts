import { describe, expect, it } from 'vitest'
import { appCategories } from '../app-categories'
import { uploadedAppRows } from '../app-rows'
import { uploaded } from './fixtures'

const [base] = uploadedAppRows([uploaded('acme.roadmap')])
const row = (key: string, label: string, category: string) => ({ ...base!, key, label, category })
const ROWS = [
  row('acme.notes', 'Notes', ''),
  row('acme.roadmap', 'Roadmap', 'Planning'),
  row('acme.deck', 'Deck', 'Design'),
  row('acme.sprints', 'Sprints', 'Planning'),
]

describe('appCategories', () => {
  it('should list named categories A to Z and the apps with none last, under Other', () => {
    const categories = appCategories(ROWS, '')

    expect(categories.map((category) => category.title)).toEqual(['Design', 'Planning', 'Other'])
    expect(categories[1]?.apps.map((app) => app.label)).toEqual(['Roadmap', 'Sprints'])
  })

  it('should keep only the apps whose name, purpose or category has the search in it', () => {
    expect(appCategories(ROWS, ' sprint').flatMap((category) => category.apps.map((app) => app.label))).toEqual([
      'Sprints',
    ])
    expect(appCategories(ROWS, 'design').map((category) => category.title)).toEqual(['Design'])
    expect(appCategories(ROWS, 'nothing like it')).toEqual([])
  })
})
