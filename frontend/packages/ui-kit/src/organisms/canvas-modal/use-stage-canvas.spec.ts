import { describe, expect, it } from 'vitest'
import { canvasViewportHeight } from '../../atoms/sandbox-frame'
import { PHONE_WIDTH, TABLET_WIDTH, defaultStageViewport, stageWindow } from './use-stage-canvas'

const STAGE = { width: 1400, height: 800 }

describe('stageWindow', () => {
  it('should fill the stage like a tab', () => {
    // The page gets the stage as its viewport, at its real size: a
    // button in the document is the size a button is.
    const window = stageWindow(STAGE, 'fill', 1200, 1)

    expect(window).toEqual({ viewportWidth: 1400, viewportHeight: 800, scale: 1 })
  })

  it('should zoom a tab the way a browser does', () => {
    // The viewport narrows and the page reflows into it, so the window
    // still fills the stage — magnified, not grown out of it.
    const window = stageWindow(STAGE, 'fill', 1200, 2)

    expect(window).toEqual({ viewportWidth: 700, viewportHeight: 400, scale: 2 })
  })

  it('should give a phone its own width whatever the stage is', () => {
    const window = stageWindow(STAGE, 'phone', 1200, 1)

    expect(window.viewportWidth).toBe(PHONE_WIDTH)
    expect(window.scale).toBe(1)
    expect(window.viewportHeight).toBe(800)
  })

  it('should shrink a device that does not fit the stage', () => {
    // Device emulation: a 1600 design on a 1000 stage is the whole
    // design, smaller, not the left 1000 pixels of it.
    const window = stageWindow({ width: 1000, height: 800 }, 'designed', 1600, 1)

    expect(window.scale).toBe(0.625)
    expect(window.viewportWidth).toBe(1600)
    expect(window.viewportHeight).toBe(1280)
  })

  it('should magnify a device rather than reflow it', () => {
    const window = stageWindow(STAGE, 'tablet', 1200, 2)

    expect(window.viewportWidth).toBe(TABLET_WIDTH)
    expect(window.scale).toBe(2)
    expect(window.viewportHeight).toBe(400)
  })

  it('should keep the window the height of the stage in every mode', () => {
    for (const viewport of ['fill', 'designed', 'tablet', 'phone'] as const) {
      const window = stageWindow(STAGE, viewport, 1200, 1)
      expect(Math.round(window.viewportHeight * window.scale)).toBe(800)
    }
  })

  it('should open a sensible page before the stage is measured', () => {
    const window = stageWindow({ width: 0, height: 0 }, 'fill', 1200, 1)

    expect(window.viewportWidth).toBe(1200)
    expect(window.viewportHeight).toBe(canvasViewportHeight(1200))
    expect(window.scale).toBe(1)
  })
})

describe('defaultStageViewport', () => {
  it('should open a phone design in a phone-sized window', () => {
    expect(defaultStageViewport(390)).toBe('designed')
  })

  it('should open anything wider as a tab', () => {
    expect(defaultStageViewport(900)).toBe('fill')
    expect(defaultStageViewport(1200)).toBe('fill')
  })
})

describe('canvasViewportHeight', () => {
  it('should give a canvas with no height of its own the stage’s shape', () => {
    // Filling the width of a 1200×800 stage with a 900-wide design is
    // a scale of 4/3, so the stage's 800 height is 600 to the document.
    expect(canvasViewportHeight(900, { width: 1200, height: 800 })).toBe(600)
  })

  it('should make that height fit the stage exactly', () => {
    const designWidth = 900
    const stage = { width: 1200, height: 800 }
    const height = canvasViewportHeight(designWidth, stage)
    expect(height * (stage.width / designWidth)).toBe(stage.height)
  })

  it('should fall back to a screen shape before the stage is measured', () => {
    expect(canvasViewportHeight(900)).toBe(563)
  })

  it('should fall back when the container has not been measured', () => {
    expect(canvasViewportHeight(900, { width: 0, height: 0 })).toBe(563)
  })
})
