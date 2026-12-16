import { describe, expect, it } from 'vitest'
import type { DeployTarget, InfrastructureTarget } from '@blacksmith/api'
import { serverEnvironments } from '../server-environments'

const target = (id: string, project: string, kind: string) =>
  ({ id, project, project_name: `Project ${project}`, kind }) as InfrastructureTarget
const own = [
  {
    id: 't2',
    name: 'Production',
    latest: { state: 'succeeded' },
    live: { state: 'succeeded' },
    runtime: { services: [] },
  },
] as unknown as DeployTarget[]

describe('serverEnvironments', () => {
  it("should put this project's environments first, with how they stand and their page, and another's by name only", () => {
    const rows = serverEnvironments(
      [target('t1', 'other', 'staging'), target('t2', 'mine', 'production')],
      own,
      'mine',
      (id) => `/env/${id}`,
    )

    expect(rows.map((row) => [row.name, row.project, row.href])).toEqual([
      ['Production', 'Project mine', '/env/t2'],
      ['Staging', 'Project other', null],
    ])
    expect(rows[0]?.status).not.toBeNull()
    expect(rows[1]?.status).toBeNull()
  })
})
