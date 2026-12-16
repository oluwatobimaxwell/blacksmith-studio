import { describe, expect, it } from 'vitest'
import { components } from '.'

/** Every `_focus`/`_focusVisible` block anywhere in a style config. */
function focusBlocks(node: unknown, path = ''): [string, Record<string, unknown>][] {
  if (!node || typeof node !== 'object') return []
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) => {
    const here = `${path}.${key}`
    const own: [string, Record<string, unknown>][] =
      (key === '_focus' || key === '_focusVisible') && value && typeof value === 'object'
        ? [[here, value as Record<string, unknown>]]
        : []
    return [...own, ...focusBlocks(value, here)]
  })
}

const FORGE_PRIMITIVES = [
  'Button',
  'Input',
  'Select',
  'Textarea',
  'NumberInput',
  'PinInput',
  'Checkbox',
  'Radio',
  'Switch',
  'Tabs',
  'SegmentedControl',
  'Pill',
  'Modal',
  'Drawer',
] as const

describe('forge focus', () => {
  it.each(FORGE_PRIMITIVES)('should never suppress the focus outline in %s', (name) => {
    for (const [, block] of focusBlocks(components[name])) {
      expect(block.outline).not.toBe('none')
      expect(block.outline).not.toBe(0)
      expect(block.outline).not.toBe('0')
    }
  })

  it.each(FORGE_PRIMITIVES)('should draw the 2px focus outline 3px off %s', (name) => {
    const blocks = focusBlocks(components[name]).filter(([path]) => path.endsWith('_focusVisible'))
    expect(blocks.length).toBeGreaterThan(0)
    for (const [, block] of blocks) {
      expect(block).toMatchObject({ outline: '2px solid', outlineColor: 'focus', outlineOffset: '3px' })
    }
  })
})
