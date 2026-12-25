import { describe, expect, it } from 'vitest'
import { moveOf } from '../move-of'
import { step } from './flow-map-fixtures'

describe('moveOf', () => {
  it("should read a ticket's move, with the route it travels down, from its step into its new stage", () => {
    expect(moveOf(step('specs', 'build'), 'k')).toEqual({
      key: 'k',
      route: 'specs->build',
      taskId: 't1',
      from: 'specs',
      to: 'build',
    })
  })
})
