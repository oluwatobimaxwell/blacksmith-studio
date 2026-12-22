import { describe, expect, it } from 'vitest'
import { projectAlert } from '../project-alert'

const headline = [{ key: 'threats', text: '3 high threats open' }] as never

describe('projectAlert', () => {
  it('should say nothing while the project is healthy', () => {
    expect(projectAlert({ score: 90, tone: 'success', label: 'Healthy' }, headline)).toBeUndefined()
  })

  it('should give the verdict and the worst thing, in its colour, when it wants a look', () => {
    expect(projectAlert({ score: 40, tone: 'danger', label: 'Critical' }, headline)).toEqual({
      tone: 'danger',
      text: 'Critical: 3 high threats open',
    })
  })
})
