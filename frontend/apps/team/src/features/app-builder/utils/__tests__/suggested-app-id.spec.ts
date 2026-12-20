import { describe, expect, it } from 'vitest'
import { suggestedAppId } from '../suggested-app-id'

describe('suggestedAppId', () => {
  it('should join the workspace handle and the name in lowercase words', () => {
    expect(suggestedAppId('acme', 'Café Planner!')).toBe('acme.cafe-planner')
  })

  it('should be empty until the app has a name', () => {
    expect(suggestedAppId('acme', '  ')).toBe('')
  })
})
