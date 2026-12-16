import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { ZoomControls } from './zoom-controls'

function controls(zoom = 1, handlers: Record<string, () => void> = {}) {
  const onExpand = vi.fn()
  const result = render(
    // The surface this sits on makes the canvas itself a button, so
    // the wrapper stands in for that.
    <div onClick={onExpand}>
      <ZoomControls
        zoom={zoom}
        onIn={handlers.onIn ?? vi.fn()}
        onOut={handlers.onOut ?? vi.fn()}
        onFit={handlers.onFit ?? vi.fn()}
      />
    </div>,
  )
  return { ...result, onExpand }
}

describe('ZoomControls', () => {
  it('should read out the current magnification', () => {
    controls(1.25)
    expect(screen.getByText('125%')).toBeInTheDocument()
  })

  it('should not let a zoom press reach the surface underneath', async () => {
    // The inline preview makes the whole canvas a button. A zoom that
    // bubbled would magnify and then immediately throw the reader into
    // the expanded view — the one place they were trying not to go.
    const onIn = vi.fn()
    const { user, onExpand } = controls(1, { onIn })

    await user.click(screen.getByRole('button', { name: 'Zoom in' }))

    expect(onIn).toHaveBeenCalledTimes(1)
    expect(onExpand).not.toHaveBeenCalled()
  })

  it('should not let the readout reach the surface underneath either', async () => {
    const onFit = vi.fn()
    const { user, onExpand } = controls(2, { onFit })

    await user.click(screen.getByRole('button', { name: 'Fit to screen' }))

    expect(onFit).toHaveBeenCalledTimes(1)
    expect(onExpand).not.toHaveBeenCalled()
  })

  it('should stop at the limits rather than pretend to keep going', () => {
    const { unmount } = controls(4)
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled()
    unmount()

    controls(0.25)
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled()
  })
})
