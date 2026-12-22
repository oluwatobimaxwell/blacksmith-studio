import { describe, expect, it } from 'vitest'
import { appCategories } from '../app-categories'
import { appsInCategoryOrder } from '../apps-in-category-order'
import { uploadedAppRows } from '../app-rows'
import { uploaded } from './fixtures'

const [base] = uploadedAppRows([uploaded('acme.roadmap')])
const row = (key: string, label: string, category: string) => ({ ...base!, key, label, category })

describe('appsInCategoryOrder', () => {
  it('should run the apps category by category, each with the category it is under', () => {
    const categories = appCategories([row('a.notes', 'Notes', ''), row('a.deck', 'Deck', 'Design')], '')

    expect(appsInCategoryOrder(categories).map(({ app, category }) => `${app.label}: ${category}`)).toEqual([
      'Deck: Design',
      'Notes: Other',
    ])
  })
})
