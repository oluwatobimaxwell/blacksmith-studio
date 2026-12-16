import { describe, expect, it } from 'vitest'
import type { TaskDocument } from '@blacksmith/api'
import { applyTaskWrite } from '../utils/apply-task-write'
import { documentToValues } from '../utils/document-to-values'
import { linkedTasks } from '../utils/linked-tasks'
import { taskOutline } from '../utils/task-outline'
import type { TaskWrite } from '../utils/task-write'
import { valuesToInput } from '../utils/values-to-input'

const OTHERS = [
  { id: 'a', code: 'PAY-001', title: 'Checkout page', status: 'todo' },
  { id: 'b', code: 'PAY-002', title: 'Refunds', status: 'done' },
] as TaskDocument['others']

const NEW: TaskDocument = {
  project_id: 'p-1',
  sprint_id: 's-1',
  sprint_name: 'Payments',
  sprint_status: 'active',
  saved_at: '2026-11-13T10:00:00Z',
  task: null,
  others: OTHERS,
}

const SAVED: TaskDocument = {
  ...NEW,
  task: {
    id: 't-1',
    code: 'PAY-003',
    status: 'todo',
    title: 'Receipts',
    description: 'Email one.',
    priority: 'high',
    domain: 'backend',
    assignee_user: 7,
    waits_on: ['a'],
    needed_by: ['b'],
    needs_design_review: true,
  },
}

const AT = '2026-11-13T11:00:00Z'

describe('documentToValues', () => {
  it('should start a new task blank, at medium priority and generic work', () => {
    expect(documentToValues(NEW)).toEqual({
      title: '',
      description: '',
      priority: 'medium',
      domain: 'generic',
      assigneeUserId: null,
      needsDesignReview: null,
      waitsOn: [],
    })
  })

  it('should hold a saved task as it was saved', () => {
    expect(documentToValues(SAVED)).toMatchObject({
      title: 'Receipts',
      assigneeUserId: 7,
      needsDesignReview: true,
      waitsOn: ['a'],
    })
  })
})

describe('valuesToInput', () => {
  it('should send the task trimmed, with the ids it waits on', () => {
    const values = { ...documentToValues(SAVED), title: '  Receipts  ' }

    expect(valuesToInput(values)).toEqual({
      title: 'Receipts',
      description: 'Email one.',
      priority: 'high',
      domain: 'backend',
      assignee_user: 7,
      needs_design_review: true,
      waits_on: ['a'],
    })
  })
})

describe('applyTaskWrite', () => {
  const values = documentToValues(SAVED)

  it('should change only the details the EM wrote', () => {
    const write: TaskWrite = { tool: 'update_task', section: 'heading', view: null, written_at: AT, domain: 'frontend' }

    expect(applyTaskWrite(values, write)).toEqual({ ...values, domain: 'frontend' })
  })

  it('should take the task off its assignee when she writes nobody', () => {
    const write: TaskWrite = {
      tool: 'update_task',
      section: 'heading',
      view: null,
      written_at: AT,
      assignee_user_id: null,
    }

    expect(applyTaskWrite(values, write).assigneeUserId).toBeNull()
  })

  it('should write the description and what it waits on over what is there', () => {
    const description: TaskWrite = {
      tool: 'update_task',
      section: 'description',
      view: null,
      written_at: AT,
      description: 'New',
    }
    const waits: TaskWrite = { tool: 'update_task', section: 'links', view: null, written_at: AT, depends_on: ['b'] }

    expect(applyTaskWrite(values, description).description).toBe('New')
    expect(applyTaskWrite(values, waits).waitsOn).toEqual(['b'])
  })
})

describe('linkedTasks', () => {
  it("should pick the listed tasks in the sprint's order", () => {
    expect(linkedTasks(OTHERS, ['b', 'a']).map((each) => each.id)).toEqual(['a', 'b'])
  })
})

describe('taskOutline', () => {
  it('should mark a written section, and count what it waits on', () => {
    expect(taskOutline({ description: 'x', waitsOn: ['a', 'b'] })).toEqual([
      { id: 'description', label: 'Description', isComplete: true },
      { id: 'links', label: 'Waits on', hint: 2, isComplete: true },
    ])
  })
})
