import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { CanvasCard } from './canvas-card'

describe('CanvasCard', () => {
  it('should name the view and say it is generated', () => {
    render(<CanvasCard title="Service topology" summary="How the pieces talk" onOpen={() => {}} />)
    expect(screen.getByText('Service topology')).toBeInTheDocument()
    expect(screen.getByText('How the pieces talk')).toBeInTheDocument()
    expect(screen.getByText(/runs sandboxed/)).toBeInTheDocument()
  })

  it('should open from anywhere on the card', () => {
    const onOpen = vi.fn()
    render(<CanvasCard title="Service topology" onOpen={onOpen} />)

    screen.getByRole('button').click()

    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('should show a view still being drawn as busy, and not open it', () => {
    render(<CanvasCard title="Dashboard" summary="reading theme.ts" isDrawing />)
    expect(screen.getByText(/drawing…/)).toBeInTheDocument()
    expect(screen.getByText('reading theme.ts')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull()
  })

  it('should mark a later version, and only a later one', () => {
    const { unmount } = render(<CanvasCard title="Dashboard" version={2} onOpen={() => {}} />)
    expect(screen.getByLabelText('Version 2')).toHaveTextContent('v2')
    unmount()

    render(<CanvasCard title="Dashboard" version={1} onOpen={() => {}} />)
    expect(screen.queryByLabelText(/Version/)).not.toBeInTheDocument()
  })
})
