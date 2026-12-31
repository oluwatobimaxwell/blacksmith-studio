import { describe, expect, it } from 'vitest'
import type { ChatHistory } from '@blacksmith/api'
import { historyRows } from '../history-rows'

const page = (runs: string[], messages: string[], start: string | null) =>
  ({
    runs: runs.map((id) => ({ id })),
    messages: messages.map((id) => ({ id })),
    start,
  }) as unknown as ChatHistory

describe('historyRows', () => {
  it('should read the pages, the newest first, as one chat oldest first', () => {
    const rows = historyRows([page(['r3', 'r4'], ['m3'], '10:05'), page(['r1', 'r2'], ['m1'], null)])

    expect(rows.runs.map((each) => each.id)).toEqual(['r1', 'r2', 'r3', 'r4'])
    expect(rows.messages.map((each) => each.id)).toEqual(['m1', 'm3'])
    expect(rows.start).toBeNull()
  })

  it('should say where the oldest page loaded starts', () => {
    expect(historyRows([page(['r3'], [], '10:05')]).start).toBe('10:05')
  })

  it('should hold nothing before a page is read', () => {
    expect(historyRows([])).toEqual({ runs: [], messages: [], start: null })
  })
})
