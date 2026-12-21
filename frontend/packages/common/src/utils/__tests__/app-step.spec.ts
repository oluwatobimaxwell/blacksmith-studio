import { describe, expect, it } from 'vitest'
import { appStepText, parseAppStep } from '../app-step'

describe('parseAppStep', () => {
  it('should read a call making an app as tried, since it is kept before it answers', () => {
    const step = parseAppStep(JSON.stringify({ tool: 'start_app', id: 'acme.savings', name: 'Savings' }))

    expect(step).toEqual({ tool: 'start_app', id: 'acme.savings', name: 'Savings', line: '' })
    expect(step && appStepText(step)).toBe('Making the app Savings')
  })

  it('should read a call opening an app as tried', () => {
    const step = parseAppStep(JSON.stringify({ tool: 'open_app', id: 'acme.savings' }))

    expect(step && appStepText(step)).toBe('Opening acme.savings')
  })

  it('should read a call offering Publish', () => {
    const step = parseAppStep(JSON.stringify({ tool: 'offer_publish', id: 'acme.savings' }))

    expect(step && appStepText(step)).toBe('Offering to publish acme.savings')
  })

  it('should read a step in an app folder as its own line', () => {
    const step = parseAppStep(JSON.stringify({ tool: 'work', id: 'acme.savings', line: 'editing `ui/app.tsx`' }))

    expect(step && appStepText(step)).toBe('editing `ui/app.tsx`')
  })

  it('should read nothing from a line that is no app step', () => {
    expect(parseAppStep('Read src/app.ts')).toBeNull()
    expect(parseAppStep(JSON.stringify({ tool: 'start_app' }))).toBeNull()
    expect(parseAppStep(JSON.stringify({ tool: 'deploy_branch', id: 'acme.savings' }))).toBeNull()
  })
})
