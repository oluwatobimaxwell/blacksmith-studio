import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import { taskAsMarkdown } from '../task-as-markdown'

function task(over: Partial<Task> = {}): Task {
  return {
    id: 't1',
    code: 'ATL-7',
    title: 'Add the reviews endpoint',
    description: '## Context\n\nRestaurants collect reviews.\n',
    ...over,
  } as Task
}

describe('taskAsMarkdown', () => {
  it('should lead with the title as a heading', () => {
    expect(taskAsMarkdown(task())).toMatch(/^# ATL-7 — Add the reviews endpoint\n/)
  })

  it('should carry the brief through untouched', () => {
    // The description is already markdown. Re-serialising it from the
    // parsed shape would drop anything the parser does not recognise,
    // which is most of a hand-written ticket.
    const raw = '## Context\n\n- one\n- two\n\n## Outcome\n\nShips.'

    expect(taskAsMarkdown(task({ description: raw }))).toContain(raw)
  })

  it('should keep the code so the copy can be traced back', () => {
    // The whole point is that it leaves Blacksmith. A brief pasted
    // into an editor with no ticket number cannot be matched to work.
    expect(taskAsMarkdown(task())).toContain('ATL-7')
  })

  it('should still title a ticket that has no code yet', () => {
    expect(taskAsMarkdown(task({ code: '' }))).toBe(
      '# Add the reviews endpoint\n\n## Context\n\nRestaurants collect reviews.\n',
    )
  })

  it('should not trail blank lines under a ticket with no brief', () => {
    // A draft the enricher has not written up yet.
    expect(taskAsMarkdown(task({ description: '' }))).toBe('# ATL-7 — Add the reviews endpoint\n')
  })

  it('should not leave the brief double-spaced from the heading', () => {
    expect(taskAsMarkdown(task({ description: '\n\n  Body.  \n\n' }))).toBe(
      '# ATL-7 — Add the reviews endpoint\n\nBody.\n',
    )
  })
})
