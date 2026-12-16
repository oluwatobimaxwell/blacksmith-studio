import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useDragToPan } from '../use-drag-to-pan'

function pointer(type: string, target: Element, clientX: number) {
  const event = new MouseEvent(type, { bubbles: true, clientX, button: 0 })
  Object.defineProperty(event, 'pointerId', { value: 1 })
  Object.defineProperty(event, 'pointerType', { value: 'mouse' })
  act(() => {
    target.dispatchEvent(event)
  })
}

function track() {
  const el = document.createElement('div')
  el.setPointerCapture = vi.fn()
  el.releasePointerCapture = vi.fn()
  el.hasPointerCapture = vi.fn(() => true)
  el.scrollLeft = 200
  const card = document.createElement('div')
  card.setAttribute('role', 'button')
  el.appendChild(card)
  document.body.appendChild(el)
  return { el, card }
}

describe('useDragToPan', () => {
  it('should scroll the track with the pointer when its empty space is dragged', () => {
    const { el } = track()
    const { result } = renderHook(() => useDragToPan({ current: el }))

    pointer('pointerdown', el, 300)
    pointer('pointermove', el, 250)

    expect(el.scrollLeft).toBe(250)
    expect(result.current.isPanning).toBe(true)
    pointer('pointerup', el, 250)
    expect(result.current.isPanning).toBe(false)
  })

  it('should leave a press on a card to the card', () => {
    const { el, card } = track()
    const { result } = renderHook(() => useDragToPan({ current: el }))

    pointer('pointerdown', card, 300)
    pointer('pointermove', el, 200)

    expect(el.scrollLeft).toBe(200)
    expect(result.current.isPanning).toBe(false)
  })

  it('should keep a short press a click', () => {
    const { el } = track()
    const { result } = renderHook(() => useDragToPan({ current: el }))

    pointer('pointerdown', el, 300)
    pointer('pointermove', el, 298)

    expect(result.current.isPanning).toBe(false)
  })
})
