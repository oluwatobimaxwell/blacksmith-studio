import { describe, expect, it } from 'vitest'
import { appStepText, parseAppStep } from '../app-step'

describe('parseAppStep', () => {
  it('should read an app the agent made, and say so', () => {
    const step = parseAppStep(JSON.stringify({ tool: 'start_app', id: 'acme.savings', name: 'Savings' }))

    expect(step).toEqual({ tool: 'start_app', id: 'acme.savings', name: 'Savings', line: '' })
    expect(step && appStepText(step)).toBe('Made the app Savings')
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
