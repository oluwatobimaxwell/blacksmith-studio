import { describe, expect, it } from 'vitest'
import { matchesShortcut, parseShortcut } from '../shortcut-keys'

const press = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init)

describe('shortcut keys', () => {
  it('should take mod as ⌘ on a Mac and Ctrl on Windows and Linux', () => {
    expect(matchesShortcut(press({ key: 'k', code: 'KeyK', metaKey: true }), parseShortcut('mod+k', true))).toBe(true)
    expect(matchesShortcut(press({ key: 'k', code: 'KeyK', ctrlKey: true }), parseShortcut('mod+k', true))).toBe(false)
    expect(matchesShortcut(press({ key: 'k', code: 'KeyK', ctrlKey: true }), parseShortcut('mod+k', false))).toBe(true)
    expect(matchesShortcut(press({ key: 'k', code: 'KeyK', metaKey: true }), parseShortcut('mod+k', false))).toBe(false)
  })

  it('should match a letter by its place, whatever Alt or the keyboard makes it type', () => {
    expect(
      matchesShortcut(
        press({ key: 'Î', code: 'KeyD', altKey: true, shiftKey: true }),
        parseShortcut('alt+shift+d', true),
      ),
    ).toBe(true)
  })

  it('should not take a letter held with more keys than written', () => {
    expect(
      matchesShortcut(press({ key: 'S', code: 'KeyS', metaKey: true, shiftKey: true }), parseShortcut('mod+s', true)),
    ).toBe(false)
  })

  it('should take a symbol by what it types, with or without the Shift some keyboards need for it', () => {
    expect(matchesShortcut(press({ key: '/', code: 'Digit7', shiftKey: true }), parseShortcut('/', false))).toBe(true)
    expect(matchesShortcut(press({ key: '/', code: 'Slash', ctrlKey: true }), parseShortcut('/', false))).toBe(false)
  })
})
