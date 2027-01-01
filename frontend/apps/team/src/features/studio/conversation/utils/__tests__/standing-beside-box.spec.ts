import { describe, expect, it } from 'vitest'
import { standingBesideBox } from '../standing-beside-box'

describe('standingBesideBox', () => {
  it('should leave a line the stage box stands for without its loader', () => {
    expect(standingBesideBox({ label: 'Working', isWorking: true }, true)).toBeNull()
  })

  it('should keep how a line it stands for failed, and every other line as it is', () => {
    const failed = { label: '1 action failed', intent: 'danger' as const }
    const working = { label: 'Working', isWorking: true }

    expect(standingBesideBox(failed, true)).toBe(failed)
    expect(standingBesideBox(working, false)).toBe(working)
  })
})
