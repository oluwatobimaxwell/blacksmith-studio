import { describe, expect, it } from 'vitest'
import { alsoDeploying } from '../utils/also-deploying'

const env = (id: string, name: string, infrastructure: string | null) => ({ id, name, infrastructure })

describe('alsoDeploying', () => {
  const live = env('1', 'Production', 'box')

  it("should name the project's other environments there and other projects' by type", () => {
    const others = [
      { id: 'e1', project: 'p1', project_name: 'Shop', kind: 'production' },
      { id: 'e2', project: 'p2', project_name: 'Blog', kind: 'staging' },
    ]
    expect(alsoDeploying(live, [live, env('2', 'Staging', 'box'), env('3', 'Demo', 'other')], others, 'p1')).toEqual([
      'Staging',
      'Blog (staging)',
    ])
  })

  it('should name nobody for an environment that deploys nowhere', () => {
    expect(alsoDeploying(env('4', 'Spare', null), [env('5', 'Other', null)], [], 'p1')).toEqual([])
  })
})
