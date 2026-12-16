import { describe, expect, it } from 'vitest'
import { currentOrgPath } from '../current-org-path'

describe('currentOrgPath', () => {
  it('should send the old pages to where they live now', () => {
    expect(currentOrgPath('')).toBe('')
    expect(currentOrgPath('members/u1')).toBe('members/u1')
    expect(currentOrgPath('team-projects/p1')).toBe('projects')
    expect(currentOrgPath('settings/billing/budgets')).toBe('billing/budgets')
    expect(currentOrgPath('settings/managers')).toBe('settings/managers')
  })
})
