import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { boardLayoutActions, useKeptLayout } from '..'

describe('board layouts', () => {
  it('should give back the layout a board was last shown in, and nothing for another board', () => {
    const { result } = renderHook(() => [useKeptLayout('work:a'), useKeptLayout('work:b')])

    act(() => boardLayoutActions.keep('work:a', 'flow'))

    expect(result.current).toEqual(['flow', undefined])
  })
})
