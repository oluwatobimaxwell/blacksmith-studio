import { describe, expect, it } from 'vitest'
import type { Deployment, DeploymentDetail, DeploymentRuntime, Environment } from '@blacksmith/api'
import { appendedLog } from '../appended-log'
import { appendedRuntime } from '../appended-runtime'
import { withDeployment, withLatestDeployment } from '../with-deployment'

const detail = (log: string) => ({ id: 'd1', state: 'running', log, log_cursor: log.length }) as DeploymentDetail
const runtime = (lines: string[], cursor: number) =>
  ({ containers: [], is_server_online: true, reported_at: null, lines, cursor, skipped: 0 }) as DeploymentRuntime
const deploy = (id: string, state: Deployment['state']) => ({ id, state }) as Deployment

describe('appendedLog', () => {
  it('should add a part that starts where the held log ends, keep one already held, and leave a gap to be read', () => {
    const held = detail('Downloading\n')

    expect(appendedLog(held, { action: 'appended', at: 12, cursor: 18, text: 'Built\n' })?.log).toBe(
      'Downloading\nBuilt\n',
    )
    expect(appendedLog(held, { action: 'appended', at: 0, cursor: 12, text: 'Downloading\n' })).toBe(held)
    expect(appendedLog(held, { action: 'appended', at: 18, cursor: 26, text: 'Started\n' })).toBeNull()
  })
})

describe('appendedRuntime', () => {
  it('should add lines right after those held, start afresh when the server did, and leave a gap to be read', () => {
    const held = runtime(['a', 'b'], 2)

    expect(appendedRuntime(held, { action: 'appended', cursor: 3, lines: ['c'] })).toMatchObject({
      lines: ['a', 'b', 'c'],
      cursor: 3,
    })
    expect(appendedRuntime(held, { action: 'appended', cursor: 2, lines: ['b'] })).toBe(held)
    expect(appendedRuntime(held, { action: 'appended', cursor: 1, lines: ['fresh'] })).toMatchObject({
      lines: ['fresh'],
      cursor: 1,
    })
    expect(appendedRuntime(held, { action: 'appended', cursor: 5, lines: ['e'] })).toBeNull()
  })
})

describe('withDeployment', () => {
  it('should change a deploy held in place, and leave one new to the list or just ended to a fresh read', () => {
    const list = [deploy('d1', 'running'), deploy('d2', 'succeeded')]

    expect(withDeployment(list, { ...deploy('d1', 'running'), stage: 'build' } as Deployment)?.[0]).toMatchObject({
      id: 'd1',
      stage: 'build',
    })
    expect(withDeployment(list, deploy('d3', 'running'))).toBeNull()
    expect(withDeployment(list, deploy('d1', 'failed'))).toBeNull()
  })
})

describe('withLatestDeployment', () => {
  it("should change an environment's newest deploy in place while it runs, and read again once it ends", () => {
    const environments = [
      { id: 'e1', latest: deploy('d1', 'running') },
      { id: 'e2', latest: null },
    ] as Environment[]

    expect(
      withLatestDeployment(environments, { ...deploy('d1', 'running'), stage: 'start' } as Deployment)?.[0]?.latest,
    ).toMatchObject({ stage: 'start' })
    expect(withLatestDeployment(environments, deploy('d1', 'succeeded'))).toBeNull()
    expect(withLatestDeployment(environments, deploy('d9', 'running'))).toBeNull()
  })
})
