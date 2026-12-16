import { describe, expect, it } from 'vitest'
import type { ReviewFinding } from '@blacksmith/api'
import { lineExtras } from '../line-extras'

const finding = { file: 'a.ts', line: 3, summary: 'x' } as ReviewFinding

describe('lineExtras', () => {
  it('should keep the findings on the new side when there are no threads', () => {
    expect(lineExtras({ 3: { data: [finding] } })).toEqual({
      newFile: { 3: { data: { findings: [finding], thread: false } } },
    })
  })

  it('should put threads on their side, beside any findings on the same line', () => {
    const threads = { lines: { old: [7], new: [3, 9] }, render: () => null }

    expect(lineExtras({ 3: { data: [finding] } }, threads)).toEqual({
      newFile: { 3: { data: { findings: [finding], thread: true } }, 9: { data: { findings: [], thread: true } } },
      oldFile: { 7: { data: { findings: [], thread: true } } },
    })
  })
})
