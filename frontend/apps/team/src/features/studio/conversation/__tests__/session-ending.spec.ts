import { describe, expect, it } from 'vitest'
import type { TaskRun } from '@blacksmith/api'
import { isEnding } from '../utils/run-activity'
import { studioStatus } from '../../screen/utils/studio-status'

const run = (fields: Partial<TaskRun>) =>
  ({ kind: 'turn', state: 'running', phase: 'writing', end_asked_at: null, ...fields }) as TaskRun
const names = { teammate: 'Maya', qa: 'Quinn' }

describe('a session asked to end', () => {
  it('should read as ending from the ask until it has ended', () => {
    expect(isEnding(run({ end_asked_at: '2026-11-27T10:00:00Z' }))).toBe(true)
    expect(isEnding(run({}))).toBe(false)
    expect(isEnding(run({ state: 'succeeded', end_asked_at: '2026-11-27T10:00:00Z' }))).toBe(false)
  })

  it('should say it is ending and saving the work', () => {
    const status = studioStatus({ task: null, run: run({ end_asked_at: '2026-11-27T10:00:00Z' }), names })

    expect(status).toEqual({ text: 'Ending the session and saving the work', tone: 'working' })
  })
})
