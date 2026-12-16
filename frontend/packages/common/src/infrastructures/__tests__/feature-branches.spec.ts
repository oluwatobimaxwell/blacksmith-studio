import { describe, expect, it } from 'vitest'
import type { Environment } from '@blacksmith/api'
import { featureBranches } from '../utils/feature-branches'

const branch = (name: string, at: string, takenDown = false) =>
  ({
    kind: 'feature',
    branch: name,
    taken_down_at: takenDown ? '2026-11-22T10:00:00Z' : null,
    latest: { id: name, state: 'succeeded', created_at: at },
    live: takenDown ? null : { id: name, state: 'succeeded', url: `https://${name}.example.dev` },
    runtime: { state: takenDown ? 'none' : 'running', detail: '' },
  }) as unknown as Environment

describe('featureBranches', () => {
  it('should list the feature environment branches, those up first and each newest deploy first', () => {
    const rows = featureBranches([
      branch('old', '2026-11-20T10:00:00Z'),
      { kind: 'staging', branch: '' } as unknown as Environment,
      branch('gone', '2026-11-22T09:00:00Z', true),
      branch('new', '2026-11-21T10:00:00Z'),
    ])

    expect(rows.map((row) => [row.branch, row.status.label, row.url])).toEqual([
      ['new', 'Live', 'https://new.example.dev'],
      ['old', 'Live', 'https://old.example.dev'],
      ['gone', 'Taken down', ''],
    ])
  })
})
