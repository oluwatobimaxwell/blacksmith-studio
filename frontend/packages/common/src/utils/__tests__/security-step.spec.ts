import { describe, expect, it } from 'vitest'
import { parseSecurityStep, securityStepText } from '../security-step'

describe('parseSecurityStep', () => {
  it('should read the findings the agent muted and say what it did', () => {
    const step = parseSecurityStep(JSON.stringify({ tool: 'mute_security_findings', finding_ids: ['f-1', 'f-2'] }))

    expect(step).toEqual({ tool: 'mute_security_findings', findingIds: ['f-1', 'f-2'] })
    expect(step && securityStepText(step)).toBe('Muted 2 findings')
  })

  it('should say a fix ticket was written for one finding', () => {
    const step = parseSecurityStep(JSON.stringify({ tool: 'write_fix_ticket', finding_ids: ['f-3'] }))

    expect(step && securityStepText(step)).toBe('Wrote a fix ticket for 1 finding')
  })

  it('should read nothing from a line that is no security step', () => {
    expect(parseSecurityStep('Read src/app.ts')).toBeNull()
    expect(parseSecurityStep(JSON.stringify({ tool: 'deploy_branch' }))).toBeNull()
  })
})
