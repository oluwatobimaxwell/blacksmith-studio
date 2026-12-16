import { describe, expect, it } from 'vitest'
import { isCardTool, toolCallDetail, toolCallState, toolCallTitle } from '../utils'

const TASK = { id: 't-1', sprintId: 's-1', code: 'LND-1', title: 'Sign in' }

describe('toolCallState', () => {
  it('should be working until the result lands', () => {
    expect(toolCallState(undefined)).toBe('working')
  })

  it('should say a refused call failed', () => {
    expect(toolCallState({ tool: 'add_task', ok: false, data: {} })).toBe('failed')
  })

  it('should be done once the result is in', () => {
    expect(toolCallState({ tool: 'add_task', ok: true, data: {} })).toBe('done')
  })
})

describe('isCardTool', () => {
  it('should not card the sprint planner', () => {
    expect(isCardTool('finalize_sprint_brief')).toBe(false)
  })
})

describe('toolCallTitle', () => {
  it('should count what a draft made', () => {
    const card = { tool: 'draft_sprint_tasks', ok: true, tasks: [TASK, { ...TASK, id: 't-2' }], data: {} }

    expect(toolCallTitle('draft_sprint_tasks', 'done', card)).toBe('Drafted 2 tasks')
  })

  it('should name the task a call created', () => {
    const card = { tool: 'add_task', ok: true, tasks: [TASK], data: {} }

    expect(toolCallTitle('add_task', 'done', card)).toBe('Added LND-1')
  })
})

describe('toolCallDetail', () => {
  it("should repeat a tool's own refusal", () => {
    const card = { tool: 'add_task', ok: false, message: 'That sprint is closed.', data: {} }

    expect(toolCallDetail(card)).toBe('That sprint is closed.')
  })

  it('should fall back to a plain sentence when the tool gave none', () => {
    expect(toolCallDetail(undefined)).toBe('It did not go through.')
  })
})
