import { describe, expect, it, vi } from 'vitest'
import { stepTabOf } from '../utils/step-tab'

describe('stepTabOf', () => {
  it('should name the tab for the kind of step, open, closing back to the tab under it', () => {
    const onClose = vi.fn()
    const tab = stepTabOf({ type: 'work', id: 'a', steps: [] }, onClose)

    expect(tab).toMatchObject({ value: 'step', label: 'Work', isActive: true, onClose })
  })
})
