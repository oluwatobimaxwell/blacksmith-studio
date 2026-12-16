import { describe, expect, it } from 'vitest'
import type { NotificationPreference } from '@blacksmith/api'
import { CATEGORY_COPY } from '../category-copy'
import { orderPreferences } from '../order-preferences'

describe('orderPreferences', () => {
  it('should put the rows in the page order and drop any the page cannot name', () => {
    const rows = [
      { category: 'docs', email_enabled: true },
      { category: 'something_new', email_enabled: true },
      { category: 'digest', email_enabled: false },
    ] as NotificationPreference[]

    expect(orderPreferences(rows, CATEGORY_COPY).map((row) => [row.copy.category, row.isOn])).toEqual([
      ['digest', false],
      ['docs', true],
    ])
  })
})
