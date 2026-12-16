import { beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { SketchEditor } from '../components/sketch/sketch-editor'

// jsdom has no PointerEvent; without one the events carry no coordinates or button.
beforeAll(() => {
  if (!window.PointerEvent) {
    class PointerEventFake extends MouseEvent {
      pointerId: number
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init)
        this.pointerId = init.pointerId ?? 0
      }
    }
    window.PointerEvent = PointerEventFake as unknown as typeof PointerEvent
  }
})

const BLANK = { width: 400, height: 200, shapes: [] }

function drawOn(stage: Element, from: [number, number], to: [number, number]) {
  stage.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 200 }) as DOMRect
  ;(stage as SVGSVGElement).setPointerCapture = vi.fn()
  fireEvent.pointerDown(stage, { clientX: from[0], clientY: from[1], button: 0, pointerId: 1 })
  fireEvent.pointerMove(stage, { clientX: to[0], clientY: to[1], pointerId: 1 })
  fireEvent.pointerUp(stage, { clientX: to[0], clientY: to[1], pointerId: 1 })
}

function open(onDone = vi.fn()) {
  render(<SketchEditor src="blob:shot" initial={BLANK} isSaving={false} onCancel={vi.fn()} onDone={onDone} />)
  const stage = screen.getByLabelText('Screenshot to draw on')
  return { onDone, stage }
}

describe('SketchEditor', () => {
  it('should keep a box dragged out on the screenshot, in its pixels', async () => {
    const { onDone, stage } = open()

    drawOn(stage, [20, 20], [120, 80])
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))

    expect(onDone).toHaveBeenCalledWith({
      width: 400,
      height: 200,
      shapes: [expect.objectContaining({ kind: 'box', x: 20, y: 20, w: 100, h: 60, color: '#ef4444' })],
    })
  })

  it('should undo and redo a mark', async () => {
    const { onDone, stage } = open()

    drawOn(stage, [20, 20], [120, 80])
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(onDone).toHaveBeenLastCalledWith({ ...BLANK, shapes: [] })

    await userEvent.click(screen.getByRole('button', { name: 'Redo' }))
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(onDone.mock.lastCall![0].shapes).toHaveLength(1)
  })

  it('should place a label where the reader clicks, in the colour picked', async () => {
    const { onDone, stage } = open()

    await userEvent.click(screen.getByRole('tab', { name: 'Text' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Blue' }))
    drawOn(stage, [40, 50], [40, 50])
    await userEvent.type(screen.getByRole('textbox', { name: 'Label' }), 'Too tight{Enter}')
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))

    expect(onDone.mock.lastCall![0].shapes).toEqual([
      expect.objectContaining({ kind: 'text', text: 'Too tight', at: { x: 40, y: 50 }, color: '#3b82f6' }),
    ])
  })

  it('should keep the click that places a label from moving focus away from the box it opens', async () => {
    const { stage } = open()
    stage.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 200 }) as DOMRect

    await userEvent.click(screen.getByRole('tab', { name: 'Text' }))
    const isLeftToBrowser = fireEvent.pointerDown(stage, { clientX: 40, clientY: 50, button: 0, pointerId: 1 })

    expect(isLeftToBrowser).toBe(false)
    expect(screen.getByRole('textbox', { name: 'Label' })).toHaveFocus()
  })
})
