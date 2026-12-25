import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { flowMapActions, useRouteMoves, useStageWorking, useWorkingRoutes } from '..'

const working = (stages: string[], routes: string[] = []) => ({
  tickets: new Set<string>(),
  stages: new Set(stages) as never,
  routes: new Set(routes),
})

afterEach(() => flowMapActions.clear())

describe('flow map store', () => {
  it('should light only the stage whose action runs', () => {
    const { result } = renderHook(() => [useStageWorking('build'), useStageWorking('test')])

    act(() => flowMapActions.showWorking(working(['build'])))

    expect(result.current).toEqual([true, false])
  })

  it('should keep what is running as it was when the same things run, so nothing reading it redraws', () => {
    const { result } = renderHook(() => useWorkingRoutes())
    act(() => flowMapActions.showWorking(working(['build'], ['plan->specs'])))
    const first = result.current

    act(() => flowMapActions.showWorking(working(['build'], ['plan->specs'])))

    expect(result.current).toBe(first)
  })

  it('should give a route the moves travelling down it, until each is dropped', () => {
    const { result } = renderHook(() => useRouteMoves('plan->specs'))
    const move = { key: 'm1', route: 'plan->specs', taskId: 't', from: 'plan', to: 'specs' } as const

    act(() => flowMapActions.addMove(move))
    expect(result.current).toEqual([move])

    act(() => flowMapActions.dropMove('m1'))
    expect(result.current).toEqual([])
  })
})
