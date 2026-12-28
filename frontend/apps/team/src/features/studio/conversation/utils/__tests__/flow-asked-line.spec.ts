import { describe, expect, it } from 'vitest'
import { flowAskedLine } from '../flow-asked-line'

const flow = { stage: 'test', agent: 'farah', role: 'tester', asked: "Run the ticket's test cases." }

describe('flowAskedLine', () => {
  it('should name the role and the stage', () => {
    expect(flowAskedLine(flow)).toBe('Flow asked the tester · Test')
  })

  it('should leave out a stage it does not know', () => {
    expect(flowAskedLine({ ...flow, stage: 'nowhere' })).toBe('Flow asked the tester')
  })

  it('should say agent when no role came with it', () => {
    expect(flowAskedLine({ ...flow, role: '' })).toBe('Flow asked the agent · Test')
  })
})
