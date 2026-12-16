import { afterEach, describe, expect, it } from 'vitest'
import { bestSnipSource, framePixels, overlap, snipSelection } from '../utils/snip'
import { rectBetween } from '../utils/sketch'

describe('rectBetween', () => {
  it('should span two corners whichever way it was dragged', () => {
    expect(rectBetween({ x: 50, y: 10 }, { x: 20, y: 40 })).toEqual({ x: 20, y: 10, w: 30, h: 30 })
  })
})

describe('overlap', () => {
  it('should keep the part of a box inside another, and nothing when they do not meet', () => {
    const frame = { left: 100, top: 50, width: 400, height: 300 }

    expect(overlap(frame, { left: 80, top: 60, width: 100, height: 100 })).toEqual({
      left: 100,
      top: 60,
      width: 80,
      height: 100,
    })
    expect(overlap(frame, { left: 0, top: 0, width: 50, height: 50 })).toBeNull()
  })
})

describe('framePixels', () => {
  it("should place a box on screen in the frame's own pixels, at the screen's density", () => {
    const frame = { box: { left: 100, top: 50, width: 400, height: 300 }, width: 800, height: 600 }

    expect(framePixels(frame, { left: 150, top: 100, width: 100, height: 50 })).toEqual({
      x: 100,
      y: 100,
      w: 200,
      h: 100,
    })
  })
})

describe('bestSnipSource', () => {
  const browser = globalThis as Record<string, unknown>
  afterEach(() => {
    delete browser.RestrictionTarget
    delete browser.CropTarget
  })

  it('should take the most exact capture this browser has', () => {
    expect(bestSnipSource().kind).toBe('tab')

    browser.CropTarget = { fromElement: async () => ({}) }
    expect(bestSnipSource().kind).toBe('region')

    browser.RestrictionTarget = { fromElement: async () => ({}) }
    expect(bestSnipSource().kind).toBe('element')
  })
})

describe('snipSelection', () => {
  const overlay = { left: 10, top: 20, width: 800, height: 600 }
  const frame = { left: 210, top: 20, width: 400, height: 600 }

  it('should take the area dragged out, on screen', () => {
    expect(snipSelection(overlay, { x: 50, y: 30, w: 100, h: 60 }, frame)).toEqual({
      left: 60,
      top: 50,
      width: 100,
      height: 60,
    })
  })

  it('should take the whole frame for a click', () => {
    expect(snipSelection(overlay, { x: 50, y: 30, w: 2, h: 1 }, frame)).toEqual(frame)
  })
})

describe('the frame script source', () => {
  it("should be the first choice once the page's agent has answered", () => {
    expect(bestSnipSource({ isReady: true, snip: async () => new ArrayBuffer(0) }).kind).toBe('frame-script')
    expect(bestSnipSource({ isReady: false, snip: async () => new ArrayBuffer(0) }).kind).not.toBe('frame-script')
  })

  it("should ask the page for the part chosen, in its own viewport pixels, past the frame's border", async () => {
    const asked: unknown[] = []
    const agent = { isReady: true, snip: async (area: unknown) => (asked.push(area), new ArrayBuffer(0)) }
    const frame = document.createElement('iframe')
    frame.getBoundingClientRect = () => ({ left: 100, top: 50, width: 402, height: 302 }) as DOMRect
    Object.defineProperties(frame, {
      clientLeft: { value: 1 },
      clientTop: { value: 1 },
      clientWidth: { value: 400 },
      clientHeight: { value: 300 },
    })
    globalThis.createImageBitmap = (async () => ({
      width: 10,
      height: 10,
      close: () => {},
    })) as unknown as typeof createImageBitmap
    HTMLCanvasElement.prototype.getContext = (() => ({
      drawImage: () => {},
    })) as unknown as typeof HTMLCanvasElement.prototype.getContext

    const captured = await bestSnipSource(agent).capture(frame, { left: 61, top: 81, width: 100, height: 40 })

    expect(asked).toEqual([{ x: 0, y: 30, width: 60, height: 40 }])
    expect(captured.box).toEqual({ left: 101, top: 81, width: 60, height: 40 })
  })
})
