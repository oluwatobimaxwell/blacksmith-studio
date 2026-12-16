import { describe, expect, it } from 'vitest'
import { qaSteps } from '../qa-steps'

describe('qaSteps', () => {
  it('should split numbered steps run together on one line', () => {
    expect(qaSteps('1. Submit an intake. 2. Then agree to the terms.')).toEqual([
      'Submit an intake.',
      'Then agree to the terms.',
    ])
  })

  it('should split numbered steps one to a line', () => {
    expect(qaSteps('1) Open the form\n2) Save it')).toEqual(['Open the form', 'Save it'])
  })

  it('should keep a number that is not a step marker inside the text', () => {
    expect(qaSteps('1. Wait 2 minutes. 2. Reload.')).toEqual(['Wait 2 minutes.', 'Reload.'])
  })

  it('should take unnumbered text a line at a time', () => {
    expect(qaSteps('Open the form\nSave it')).toEqual(['Open the form', 'Save it'])
  })
})
