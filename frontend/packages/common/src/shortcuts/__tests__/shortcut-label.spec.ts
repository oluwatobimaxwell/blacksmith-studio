import { describe, expect, it } from 'vitest'
import { shortcutLabel } from '../shortcut-label'

describe('shortcutLabel', () => {
  it("should name a shortcut's keys as a Mac shows them, in its order", () => {
    expect(shortcutLabel('mod+p', true)).toEqual(['⌘', 'P'])
    expect(shortcutLabel('mod+shift+f', true)).toEqual(['⇧', '⌘', 'F'])
  })

  it('should name them as Windows and Linux do', () => {
    expect(shortcutLabel('mod+p', false)).toEqual(['Ctrl', 'P'])
    expect(shortcutLabel('mod+shift+f', false)).toEqual(['Ctrl', 'Shift', 'F'])
  })
})
