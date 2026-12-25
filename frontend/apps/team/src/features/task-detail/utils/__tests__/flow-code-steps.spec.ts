import { describe, expect, it } from 'vitest'
import type { PipelineStep } from '@blacksmith/common'
import { flowCodeSteps } from '../flow-code-steps'

const step = (key: PipelineStep['key'], state: PipelineStep['state']) => ({ key, state }) as PipelineStep
const steps = (branch: PipelineStep['state']) => [step('branch', branch), step('pr', 'todo'), step('review', 'todo')]

describe('flowCodeSteps', () => {
  it('should show the branch and pull request once the ticket reaches Build', () => {
    expect(flowCodeSteps(steps('active'), 'build').map((s) => s.key)).toEqual(['branch', 'pr'])
  })

  it('should show nothing before Build while there is no code', () => {
    expect(flowCodeSteps(steps('active'), 'specs')).toEqual([])
  })

  it('should still show the code of a ticket sent back to Specs', () => {
    expect(flowCodeSteps(steps('done'), 'specs')).toHaveLength(2)
  })
})
