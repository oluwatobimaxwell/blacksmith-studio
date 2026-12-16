import { describe, expect, it } from 'vitest'
import { toolSpan, toolSummary } from '../utils/tool-summary'
import { toolStepOf } from '../../conversation/utils/turn-blocks'

const step = (seq: number, line: string, at?: string) => toolStepOf('r', { seq, line, at })

describe('toolSummary', () => {
  it('should count distinct files read, and searches', () => {
    expect(
      toolSummary([
        step(1, 'reading `a.py`'),
        step(2, 'reading `a.py`'),
        step(3, 'reading `b.py`'),
        step(4, 'searching for `logout`'),
      ]),
    ).toBe('Read 2 files, 1 search')
  })

  it('should count each file changed once', () => {
    expect(
      toolSummary([
        step(1, 'editing `a.py`'),
        step(2, 'editing `a.py`'),
        step(3, 'writing `b.py`'),
        step(4, 'reading `c.py`'),
      ]),
    ).toBe('Read 1 file, changed 2 files')
  })

  it('should not count a change that names no file', () => {
    expect(toolSummary([step(1, 'editing `False`'), step(2, 'editing `a.py`')])).toBe('Changed 1 file')
  })

  it('should count commands run', () => {
    expect(toolSummary([step(1, 'checking `pytest`'), step(2, 'checking `ls`')])).toBe('Ran 2 commands')
  })
})

describe('toolSpan', () => {
  it('should say how long the steps took', () => {
    expect(
      toolSpan([step(1, 'reading `a.py`', '2026-09-24T10:00:00Z'), step(2, 'reading `b.py`', '2026-09-24T10:00:48Z')]),
    ).toBe('48s')
  })

  it('should say nothing about steps that were not timed', () => {
    expect(toolSpan([step(1, 'reading `a.py`')])).toBeNull()
  })
})
