import type { TaskMessage, TaskRun } from '@blacksmith/api'

export function run(id: string, over: Record<string, unknown> = {}): TaskRun {
  return {
    id,
    kind: 'turn',
    state: 'succeeded',
    message: '',
    summary: '',
    blocked_action: '',
    commit_sha: '',
    created_at: '2026-09-24T10:00:00Z',
    started_at: '2026-09-24T10:00:05Z',
    ended_at: '2026-09-24T10:10:00Z',
    pr_number: null,
    steps: [],
    ...over,
  } as unknown as TaskRun
}

export function message(id: string, created_at: string, over: Partial<TaskMessage> = {}): TaskMessage {
  return {
    id,
    created_at,
    body: id,
    attachments: [],
    delivered_at: null,
    author: null,
    run: null,
    ...over,
  } as TaskMessage
}
