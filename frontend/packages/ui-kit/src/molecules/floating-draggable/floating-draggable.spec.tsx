import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@blacksmith/test-utils'
import { DragHandle } from './drag-handle'
import { FloatingDraggable } from './floating-draggable'

/** jsdom has no PointerEvent: a mouse event carrying a pointer id stands in. */
class TestPointerEvent extends MouseEvent {
  pointerId: number
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init)
    this.pointerId = init.pointerId ?? 0
  }
}

function show(onClick = vi.fn()) {
  render(
    <FloatingDraggable positionKey="test-float">
      <DragHandle />
      <button onClick={onClick}>Ask Maya</button>
    </FloatingDraggable>,
  )
  return {
    onClick,
    button: screen.getByRole('button', { name: 'Ask Maya' }),
    handle: screen.getByRole('button', { name: 'Move' }),
  }
}

function drag(target: HTMLElement) {
  fireEvent.pointerDown(target, { button: 0, clientX: 300, clientY: 100, pointerId: 1 })
  fireEvent.pointerMove(target, { clientX: 250, clientY: 70, pointerId: 1 })
  fireEvent.pointerUp(target, { clientX: 250, clientY: 70, pointerId: 1 })
}

const stored = () => JSON.parse(localStorage.getItem('test-float') ?? 'null')

describe('FloatingDraggable', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('PointerEvent', TestPointerEvent)
    Element.prototype.setPointerCapture = vi.fn()
    Element.prototype.releasePointerCapture = vi.fn()
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(120)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('should start at the bottom right of what holds it', () => {
    const { button } = show()

    expect(button.parentElement).toHaveStyle({ right: '16px', bottom: '16px' })
  })

  it('should move by its handle and remember where it was left', () => {
    const { handle } = show()

    drag(handle)

    expect(stored()).toEqual({ right: 66, bottom: 46 })
  })

  it('should stay put when what it holds is pressed and moved, and click it', () => {
    const { onClick, button } = show()

    drag(button)
    fireEvent.click(button)

    expect(stored()).toBeNull()
    expect(onClick).toHaveBeenCalled()
  })

  it('should click nothing at the end of a drag, and click again after it', async () => {
    const onHandleClick = vi.fn()
    render(
      <FloatingDraggable positionKey="test-float">
        <span onClick={onHandleClick}>
          <DragHandle />
        </span>
      </FloatingDraggable>,
    )
    const handle = screen.getByRole('button', { name: 'Move' })

    drag(handle)
    fireEvent.click(handle)
    expect(onHandleClick).not.toHaveBeenCalled()

    await new Promise((resolve) => setTimeout(resolve, 0))
    fireEvent.click(handle)
    expect(onHandleClick).toHaveBeenCalledTimes(1)
  })
})
