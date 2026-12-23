import { describe, expect, it } from 'vitest'
import { flowColumns } from '../flow-columns'
import { board, task } from './flow-board-fixtures'

describe('flowColumns', () => {
  it("should put each ticket under its stage's column", () => {
    const [build] = flowColumns(board(), [task('a', 'build'), task('b', 'test')])
    expect(build?.tasks.map((t) => t.id)).toEqual(['a'])
  })

  it('should put an urgent ticket first in its column', () => {
    const [build] = flowColumns(board(), [task('a', 'build'), task('b', 'build', { expedite: true })])
    expect(build?.tasks.map((t) => t.id)).toEqual(['b', 'a'])
  })

  it('should show in Done only what closed since the board says', () => {
    const tasks = [
      task('old', 'done', { completed_at: '2026-12-01T00:00:00Z' }),
      task('new', 'done', { completed_at: '2026-12-20T00:00:00Z' }),
    ]
    const done = flowColumns(board(), tasks)[1]
    expect(done?.tasks.map((t) => t.id)).toEqual(['new'])
  })
})
