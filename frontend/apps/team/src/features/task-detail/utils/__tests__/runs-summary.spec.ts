import { describe, expect, it } from 'vitest'
import type { FlowActionRun } from '@blacksmith/api'
import { runsSummary } from '../runs-summary'

const run = (status: FlowActionRun['status']) => ({ status }) as FlowActionRun

describe('runsSummary', () => {
  it('should count the steps and say how many failed or are still running', () => {
    expect(runsSummary([run('done'), run('failed'), run('running'), run('done')])).toBe('4 steps, 1 failed, 1 running')
    expect(runsSummary([run('done')])).toBe('1 step')
  })
})
