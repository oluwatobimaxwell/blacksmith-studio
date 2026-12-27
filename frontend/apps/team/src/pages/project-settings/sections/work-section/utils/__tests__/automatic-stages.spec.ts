import { describe, expect, it } from 'vitest'
import { automaticStagesOf, withStage } from '../automatic-stages'

describe('automatic stages', () => {
  it('should keep the board order whichever stage is switched on first', () => {
    expect(withStage(['deploy'], 'plan', true)).toEqual(['plan', 'deploy'])
  })

  it('should switch a stage off and leave the others', () => {
    expect(withStage(['plan', 'test'], 'plan', false)).toEqual(['test'])
  })

  it('should read no stages while the settings are not known', () => {
    expect(automaticStagesOf(undefined)).toEqual([])
  })
})
