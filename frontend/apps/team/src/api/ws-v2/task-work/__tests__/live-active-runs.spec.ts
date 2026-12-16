import { describe, expect, it } from 'vitest'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { ActiveRunsSnapshot } from '@/api/hooks/tasks'
import type { TaskLiveEvent } from '../types'
import { liveActiveRuns } from '../utils/live-active-runs'

const message = (data: TaskLiveEvent) => ({ data }) as ChannelMessage<TaskLiveEvent>

const snapshot = (at: string, runIds: string[]): ActiveRunsSnapshot => ({
  projectId: 'p1',
  at,
  runs: runIds.map((runId) => ({
    runId,
    taskId: 't1',
    sprintId: 's1',
    taskCode: 'ATL-7',
    taskTitle: 'Save drafts',
    agentSlug: 'tunde',
    kind: 'implement',
    state: 'running',
    ownerId: null,
    ownerName: '',
    sandboxState: 'ready',
    conversationId: null,
    since: 1,
  })),
})
const working = (at: string, runIds: string[]) =>
  message({
    action: 'working',
    project_id: 'p1',
    at,
    runs: runIds.map((run_id) => ({ run_id, task_id: 't1', sprint_id: 's1', state: 'running' })),
  })

describe('liveActiveRuns', () => {
  it('should show the newest set the socket sent', () => {
    expect(liveActiveRuns(snapshot('2026-09-25T10:00:00Z', ['r1']), [working('2026-09-25T10:01:00Z', [])])).toEqual([])
  })

  it('should keep the page copy when it is newer', () => {
    const runs = liveActiveRuns(snapshot('2026-09-25T10:02:00Z', ['r1']), [working('2026-09-25T10:01:00Z', [])])

    expect(runs.map((run) => run.runId)).toEqual(['r1'])
  })
})
