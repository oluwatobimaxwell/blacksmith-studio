import { describe, expect, it } from 'vitest'
import type { SprintStudio } from '@blacksmith/api'
import { commitBlocker } from '../utils/commit-blocker'
import { firstInvalidSection } from '../utils/first-invalid-section'
import { neededBy } from '../utils/needed-by'
import { applyWrite } from '../utils/apply-write'
import type { SprintWrite } from '../utils/sprint-write'
import type { SprintFormValues } from '../utils/sprint-form-values'
import { studioToValues } from '../utils/studio-to-values'
import { valuesToPlan } from '../utils/values-to-plan'

const STUDIO = {
  id: 's-1',
  project_id: 'p-1',
  number: 3,
  code: 'PAY',
  name: 'Payments',
  goal: 'Customers can pay',
  brief: '',
  start_date: '2026-11-02',
  end_date: '2026-11-16',
  status: 'draft',
  updated_at: '2026-11-13T10:00:00Z',
  tasks: [
    {
      id: 't-1',
      code: 'PAY-001',
      title: 'Checkout page',
      description: 'Card form',
      priority: 'high',
      domain: 'frontend',
      assignee_user: 7,
      status: 'draft',
      order: 1000,
      depends_on: [],
    },
    {
      id: 't-2',
      code: 'PAY-002',
      title: 'Receipts',
      description: '',
      priority: 'medium',
      domain: 'backend',
      assignee_user: null,
      status: 'draft',
      order: 2000,
      depends_on: ['t-1'],
    },
  ],
} as unknown as SprintStudio

const AT = { written_at: '2026-11-13T11:00:00Z' }

function write(change: Record<string, unknown>): SprintWrite {
  return { ...AT, section: 'tasks', ...change } as SprintWrite
}

describe('studioToValues', () => {
  it('should key each saved task by its id', () => {
    const values = studioToValues(STUDIO)

    expect(values.tasks.map((task) => [task.key, task.id, task.dependsOn])).toEqual([
      ['t-1', 't-1', []],
      ['t-2', 't-2', ['t-1']],
    ])
  })
})

describe('applyWrite', () => {
  const values = studioToValues(STUDIO)

  it('should write only the part the EM wrote, keeping the rest as the team left it', () => {
    const next = applyWrite(
      { ...values, brief: 'Written by the team' },
      write({ tool: 'update_sprint', section: 'goal', goal: 'Ship it' }),
    )

    expect([next.goal, next.brief, next.tasks]).toEqual(['Ship it', 'Written by the team', values.tasks])
  })

  it('should keep the dates she left out', () => {
    const next = applyWrite(values, write({ tool: 'update_sprint', section: 'heading', name: 'Payments v2' }))

    expect([next.name, next.startDate, next.endDate]).toEqual(['Payments v2', '2026-11-02', '2026-11-16'])
  })

  it('should rewrite a task by its id, keeping its place and the description she left out', () => {
    const next = applyWrite(values, write({ tool: 'update_task', key: 't-1', title: 'Card checkout page' }))

    expect(next.tasks.map((task) => task.title)).toEqual(['Card checkout page', 'Receipts'])
    expect(next.tasks[0]).toMatchObject({ key: 't-1', id: 't-1', description: 'Card form', priority: 'high' })
  })

  it('should add a new task by her key, where she put it, waiting on tasks by their keys', () => {
    const added = applyWrite(
      values,
      write({ tool: 'add_task', key: 't9', title: 'Refunds', after: 't-1', depends_on: ['t-1'] }),
    )
    const first = applyWrite(added, write({ tool: 'add_task', key: 't8', title: 'Spike', after: 'start' }))

    expect(first.tasks.map((task) => task.key)).toEqual(['t8', 't-1', 't9', 't-2'])
    expect(added.tasks[1]).toMatchObject({ key: 't9', id: undefined, dependsOn: ['t-1'], priority: 'medium' })
  })

  it('should move a task she places elsewhere', () => {
    const next = applyWrite(values, write({ tool: 'update_task', key: 't-2', title: 'Receipts', after: 'start' }))

    expect(next.tasks.map((task) => task.key)).toEqual(['t-2', 't-1'])
  })

  it('should set who a task is for and its kind of work, and keep them when she leaves them out', () => {
    const set = applyWrite(
      values,
      write({ tool: 'update_task', key: 't-2', title: 'Receipts', assignee_user_id: 7, domain: 'devops' }),
    )
    const kept = applyWrite(values, write({ tool: 'update_task', key: 't-1', title: 'Checkout page' }))
    const cleared = applyWrite(
      values,
      write({ tool: 'update_task', key: 't-1', title: 'Checkout page', assignee_user_id: null }),
    )

    expect(set.tasks[1]).toMatchObject({ assigneeUserId: 7, domain: 'devops' })
    expect(kept.tasks[0]).toMatchObject({ assigneeUserId: 7, domain: 'frontend' })
    expect(cleared.tasks[0]!.assigneeUserId).toBeNull()
  })

  it('should take a task out, and out of what waits on it', () => {
    const next = applyWrite(values, write({ tool: 'remove_task', key: 't-1' }))

    expect(next.tasks.map((task) => [task.key, task.dependsOn])).toEqual([['t-2', []]])
  })
})

describe('valuesToPlan', () => {
  it('should send every task in order with its key, id and the keys it waits on', () => {
    const plan = valuesToPlan({ ...studioToValues(STUDIO), name: '  Payments  ' })

    expect(plan.name).toBe('Payments')
    expect(plan.tasks.map((task) => [task.key, task.id, task.depends_on])).toEqual([
      ['t-1', 't-1', []],
      ['t-2', 't-2', ['t-1']],
    ])
    expect(plan.tasks.map((task) => [task.assignee_user, task.domain])).toEqual([
      [7, 'frontend'],
      [null, 'backend'],
    ])
  })
})

describe('commitBlocker', () => {
  const values: SprintFormValues = studioToValues(STUDIO)

  it('should ask for a goal, then a task, before a commit', () => {
    expect(commitBlocker({ ...values, goal: ' ' })).toBe('Give the sprint a goal before committing it.')
    expect(commitBlocker({ ...values, tasks: [] })).toBe('Add at least one task before committing the sprint.')
    expect(commitBlocker(values)).toBeNull()
  })
})

describe('firstInvalidSection', () => {
  it('should bring up the section that holds the first field that failed', () => {
    expect(firstInvalidSection({ tasks: [{ title: { type: 'validate', message: 'Give the task a title.' } }] })).toBe(
      'tasks',
    )
    expect(
      firstInvalidSection({ endDate: { type: 'validate', message: 'The sprint has to end after it starts.' } }),
    ).toBeNull()
    expect(firstInvalidSection({ name: { type: 'validate', message: 'Give the sprint a name.' } })).toBeNull()
  })
})

describe('task links in the plan', () => {
  const values = studioToValues(STUDIO)

  it('should name what waits on a task, as the list labels it', () => {
    expect(neededBy(values.tasks, 't-1')).toEqual(['2. Receipts'])
    expect(neededBy(values.tasks, 't-2')).toEqual([])
  })

  it("should carry a saved task's code and status for the page to show", () => {
    expect(values.tasks[0]).toMatchObject({ code: 'PAY-001', status: 'draft' })
  })
})
