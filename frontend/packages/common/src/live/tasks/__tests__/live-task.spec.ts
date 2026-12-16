import { describe, expect, it } from 'vitest'
import type { Task } from '@blacksmith/api'
import type { ChannelMessage } from '../../../realtime'
import type { TicketLiveEvent } from '../types'
import { liveTask } from '../utils/live-task'

const message = (data: TicketLiveEvent) => ({ data }) as ChannelMessage<TicketLiveEvent>
const dbTask = {
  id: 't1',
  status: 'in_progress',
  github_pr_number: null,
  updated_at: '2026-10-22T10:00:00Z',
  capabilities: { can_edit: { state: true } },
} as unknown as Task
const at = (time: string) => `2026-10-22T${time}:00Z`

describe('liveTask', () => {
  it('should show the page copy until the socket sends the ticket', () => {
    expect(liveTask([], 't1', dbTask)).toBe(dbTask)
  })

  it("should show what the socket last sent, with this viewer's own capabilities", () => {
    const sent = message({
      action: 'task',
      task_id: 't1',
      task: { ...dbTask, status: 'in_review', github_pr_number: 8, updated_at: at('10:05') },
    })

    const task = liveTask([sent], 't1', dbTask)

    expect([task?.status, task?.github_pr_number]).toEqual(['in_review', 8])
    expect(task?.capabilities).toBe(dbTask.capabilities)
  })

  it('should ignore another ticket', () => {
    const sent = message({ action: 'task', task_id: 't2', task: { ...dbTask, id: 't2', status: 'done' } })

    expect(liveTask([sent], 't1', dbTask)?.status).toBe('in_progress')
  })

  it('should keep the page copy when it is newer than anything the socket sent', () => {
    const stale = message({
      action: 'task',
      task_id: 't1',
      task: { ...dbTask, status: 'todo', updated_at: at('09:00') },
    })

    expect(liveTask([stale], 't1', dbTask)?.status).toBe('in_progress')
  })

  it("should take the newest copy by the ticket's own time, not by which message came last", () => {
    const newer = message({
      action: 'task',
      task_id: 't1',
      task: { ...dbTask, status: 'done', updated_at: at('10:10') },
    })
    const olderInList = message({
      action: 'tasks',
      sprint_id: 's1',
      at: at('10:11'),
      board_statuses: [],
      tasks: [{ ...dbTask, status: 'in_review', updated_at: at('10:05') }],
    })

    expect(liveTask([newer, olderInList], 't1', dbTask)?.status).toBe('done')
  })

  it('should let the later message win when two copies were written at the same moment', () => {
    const first = message({
      action: 'task',
      task_id: 't1',
      task: { ...dbTask, status: 'in_review', updated_at: at('10:05') },
    })
    const second = message({
      action: 'task',
      task_id: 't1',
      task: { ...dbTask, status: 'walkthrough', updated_at: at('10:05') },
    })

    expect(liveTask([first, second], 't1', dbTask)?.status).toBe('walkthrough')
  })

  it('should take the socket copy over a page copy written at the same moment', () => {
    const sent = message({ action: 'task', task_id: 't1', task: { ...dbTask, github_pr_number: 9 } })

    expect(liveTask([sent], 't1', dbTask)?.github_pr_number).toBe(9)
  })
})
