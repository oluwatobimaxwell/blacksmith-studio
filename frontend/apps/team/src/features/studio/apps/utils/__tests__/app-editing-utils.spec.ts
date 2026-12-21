import { describe, expect, it } from 'vitest'
import { appAskMessage } from '../app-ask-message'
import { appKeyOf } from '../app-key-of'

describe('appKeyOf', () => {
  it("should read an app's id from its key or its dev install's", () => {
    expect(appKeyOf('acme.savings')).toBe('acme.savings')
    expect(appKeyOf('acme.savings.dev-3f9a1c2b7d')).toBe('acme.savings')
  })
})

describe('appAskMessage', () => {
  it('should name the app the change is asked of', () => {
    expect(appAskMessage({ name: 'Savings', key: 'acme.savings' }, 'Make the total bold')).toBe(
      'In the app Savings (`acme.savings`): Make the total bold',
    )
  })
})
