import { describe, expect, it } from 'vitest'
import type { TaskStatusEnum } from '@blacksmith/api'
import { flowEdges } from '../flow-edges'

const ALL = new Set<TaskStatusEnum>(['backlog', 'plan', 'specs', 'build', 'test', 'deploy', 'done', 'maintain'])
const NONE = new Set<string>()

describe('flowEdges', () => {
  it('should draw the path and the usual ways back', () => {
    const ids = flowEdges(ALL, NONE, []).map((edge) => edge.id)

    expect(ids).toEqual(
      expect.arrayContaining([
        'backlog->plan',
        'deploy->done',
        'test->build',
        'specs->plan',
        'done->maintain',
        'maintain->build',
      ]),
    )
  })

  it('should run the dashes of the route an action is running for', () => {
    const edges = flowEdges(ALL, new Set(['specs->build']), [])

    expect(edges.find((edge) => edge.id === 'specs->build')?.animated).toBe(true)
  })

  it('should draw a move down a route Flow does not usually draw, going on out of the right side and back under the path', () => {
    const edges = flowEdges(ALL, NONE, ['deploy->plan', 'backlog->specs'])
    const handles = (id: string) => {
      const edge = edges.find((each) => each.id === id)
      return [edge?.sourceHandle, edge?.targetHandle]
    }

    expect(handles('deploy->plan')).toEqual(['out-bottom', 'in-bottom'])
    expect(handles('backlog->specs')).toEqual(['out-right', 'in-left'])
  })

  it('should leave out a route to a stage the board does not have', () => {
    const ids = flowEdges(new Set<TaskStatusEnum>(['build', 'review']), NONE, []).map((edge) => edge.id)

    expect(ids).toEqual(['build->review', 'review->build'])
  })
})
