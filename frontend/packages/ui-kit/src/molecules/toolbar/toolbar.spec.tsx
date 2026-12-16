import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Toolbar } from './toolbar'

describe('Toolbar', () => {
  it('should stack above its surface by default', () => {
    render(<Toolbar start="Title" onClose={vi.fn()} />)
    const bar = screen.getByRole('banner')
    expect(bar).not.toHaveStyle({ position: 'absolute' })
  })

  it('should float into the corner when overlaid', () => {
    // For a panel that opens on a full-bleed portrait: a bar above it
    // crops the picture, and pinning to the right rather than spanning
    // keeps the bar down to its actions.
    render(<Toolbar onClose={vi.fn()} overlay />)
    const bar = screen.getByRole('banner')
    expect(bar).toHaveStyle({ position: 'absolute' })
    expect(bar).toHaveStyle({ top: '0px' })
    expect(bar).toHaveStyle({ right: '0px' })
  })

  it('should give the overlaid close a scrim so it reads on an image', () => {
    // Default is ink-on-surface, which lands dark-on-dark over a photo.
    render(<Toolbar onClose={vi.fn()} overlay closeLabel="Close panel" />)
    const close = screen.getByRole('button', { name: /close panel/i })
    expect(close).toHaveStyle({ color: 'rgb(255, 255, 255)' })
    // And a circle, not a pill — width and height are set apart on the
    // kit's IconButton, so `borderRadius` alone would not give one.
    expect(close).toHaveStyle({ width: '32px', height: '32px' })
  })

  it('should still let a caller replace the actions entirely', () => {
    render(<Toolbar onClose={vi.fn()} overlay end={<button>Mine</button>} />)
    expect(screen.getByRole('button', { name: 'Mine' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /close/i })).toBeNull()
  })
})
