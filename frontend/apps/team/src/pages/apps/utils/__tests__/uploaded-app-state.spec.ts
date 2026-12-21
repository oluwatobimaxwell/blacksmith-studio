import { describe, expect, it } from 'vitest'
import { uploadedAppState } from '../uploaded-app-state'

describe('uploadedAppState', () => {
  it('should say suspended before in development, and nothing for an app that simply runs', () => {
    expect(uploadedAppState({ isSuspended: true, isInDevelopment: true })).toBe('Suspended')
    expect(uploadedAppState({ isSuspended: false, isInDevelopment: true })).toBe('In development')
    expect(uploadedAppState({ isSuspended: false, isInDevelopment: false })).toBe('')
  })
})
