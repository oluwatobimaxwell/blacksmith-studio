import { describe, expect, it } from 'vitest'
import { deployOutcome } from '../deploy-outcome'

describe('deployOutcome', () => {
  it('should say why a deploy failed, as trouble', () => {
    expect(deployOutcome({ state: 'failed', error: 'Build broke' })).toEqual({ text: 'Build broke', isFailure: true })
  })

  it('should say who stopped a deploy, quietly', () => {
    expect(deployOutcome({ state: 'stopped', error: 'Stopped by Ada' })).toEqual({
      text: 'Stopped by Ada',
      isFailure: false,
    })
  })

  it('should say nothing for a deploy that ran or one with no reason', () => {
    expect(deployOutcome({ state: 'succeeded', error: '' })).toBeNull()
    expect(deployOutcome({ state: 'failed', error: '' })).toBeNull()
    expect(deployOutcome(null)).toBeNull()
  })
})
