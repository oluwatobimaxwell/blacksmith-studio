import { describe, expect, it } from 'vitest'
import { serverChoices } from '../utils/server-choices'

const infra = (id: string, project: string | null, names: string[]) => ({
  id,
  project,
  nodes: names.map((name) => ({ name })),
})

describe('serverChoices', () => {
  it("should offer the project's own and shared servers, saying which environments use them", () => {
    const choices = serverChoices(
      [infra('own', 'p1', ['Server 1']), infra('shared', null, ['Box A', 'Box B'])],
      [{ name: 'Production', infrastructure: 'own' }],
      'p1',
      '',
    )
    expect(choices).toEqual([
      { id: 'own', servers: 'Server 1', usedBy: 'Used by Production' },
      { id: 'shared', servers: 'Box A, Box B', usedBy: 'Not used by an environment yet' },
    ])
  })

  it("should never offer another project's own servers, an empty group, or those it deploys to now", () => {
    const listed = [infra('theirs', 'p2', ['Their box']), infra('empty', 'p1', []), infra('current', 'p1', ['Mine'])]
    expect(serverChoices(listed, [], 'p1', 'current')).toEqual([])
  })
})
