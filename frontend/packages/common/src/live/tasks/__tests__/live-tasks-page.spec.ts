import { describe, expect, it } from 'vitest'
import type { ChannelMessage } from '../../../realtime'
import type { PaginatedTaskList, Task } from '@blacksmith/api'
import type { TicketLiveEvent } from '../types'
import { liveTask } from '../utils/live-task'
import { liveTasksPage } from '../utils/live-tasks-page'

const can = { can_delete: { state: true, reason: '' }, can_request_review: { state: true, reason: '' } }
const task = (id: string, status: string, assignee_user: number | null = null) =>
  ({ id, status, assignee_user, capabilities: can }) as unknown as Task
const db = (results: Task[]): PaginatedTaskList =>
  ({ count: results.length, total_pages: 1, page: 1, page_size: 100, results }) as PaginatedTaskList
const tasks = (list: Task[]) =>
  ({
    action: 'tasks',
    sprint_id: 's1',
    at: '2026-09-25T10:00:00Z',
    board_statuses: ['todo', 'in_progress', 'in_review', 'done'],
    tasks: list.map(({ capabilities: _, ...rest }) => rest),
  }) as Extract<TicketLiveEvent, { action: 'tasks' }>

describe('liveTasksPage', () => {
  it('should show the board statuses when no status was asked for', () => {
    const page = liveTasksPage(tasks([task('a', 'todo'), task('b', 'draft')]), {}, db([task('a', 'todo')]))

    expect(page?.results.map((t) => t.id)).toEqual(['a'])
  })

  it('should add a ticket the socket sent that the page never loaded', () => {
    const page = liveTasksPage(tasks([task('a', 'todo'), task('new', 'todo')]), {}, db([task('a', 'todo')]))

    expect(page?.results.map((t) => t.id)).toEqual(['a', 'new'])
    expect(page?.results[1]?.capabilities).toEqual(can)
  })

  it('should drop a ticket the sprint no longer has', () => {
    expect(liveTasksPage(tasks([]), {}, db([task('gone', 'todo')]))?.results).toEqual([])
  })

  it('should filter by status and assignee as the endpoint does', () => {
    const sent = tasks([task('a', 'done', 7), task('b', 'done', 8), task('c', 'todo', 7)])

    expect(liveTasksPage(sent, { status: 'done', assigneeUserId: '7' }, db([]))?.results.map((t) => t.id)).toEqual([
      'a',
    ])
  })

  it('should not grant a delete it cannot vouch for', () => {
    const page = liveTasksPage(tasks([task('new', 'todo')]), {}, db([]))

    expect(page?.results[0]?.capabilities.can_delete.state).toBe(false)
  })
})

describe('liveTask', () => {
  it("should read the ticket from its sprint's list when that is the newest word", () => {
    const messages = [
      { data: { action: 'task', task_id: 'a', task: task('a', 'todo') } },
      { data: tasks([task('a', 'in_review')]) },
    ] as ChannelMessage<TicketLiveEvent>[]

    expect(liveTask(messages, 'a', task('a', 'todo'))?.status).toBe('in_review')
  })
})
