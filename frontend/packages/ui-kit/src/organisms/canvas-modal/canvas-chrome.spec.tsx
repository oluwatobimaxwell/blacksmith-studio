import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { CanvasChrome, type CanvasChromeProps } from './canvas-chrome'
import { CanvasChromeCompact } from './canvas-chrome-compact'

function props(overrides: Partial<CanvasChromeProps> = {}): CanvasChromeProps {
  return {
    title: 'Service topology',
    designWidth: 1200,
    viewport: 'fill',
    onViewportChange: vi.fn(),
    readout: '390 × 700',
    onReload: vi.fn(),
    onDownload: vi.fn(),
    isSourceOpen: false,
    canShowSource: true,
    onToggleSource: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
}

describe('CanvasChrome', () => {
  it('should lay every control out in one bar', () => {
    render(<CanvasChrome {...props()} />)

    expect(screen.getByRole('tab', { name: 'Fill the stage' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download as image' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'View source' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'More' })).not.toBeInTheDocument()
  })
})

describe('CanvasChromeCompact', () => {
  it('should keep only the address, the host action and close in the bar', () => {
    render(<CanvasChromeCompact {...props({ actions: <button>File</button> })} />)

    expect(screen.getByText('Service topology')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'File' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reload' })).not.toBeInTheDocument()
  })

  it('should fold the window sizes and page controls into the menu', async () => {
    const p = props({ viewport: 'phone' })
    const { user } = render(<CanvasChromeCompact {...p} />)

    await user.click(screen.getByRole('button', { name: 'More' }))

    // The menu opens on an animation frame; wait for it rather than
    // assert on the frame the click landed in.
    for (const name of ['Fill', 'Designed · 1200px', 'Tablet', 'Phone', 'Reload', 'Download as image', 'View source']) {
      expect(await screen.findByRole('menuitem', { name })).toBeInTheDocument()
    }
    await user.click(await screen.findByRole('menuitem', { name: 'Tablet' }))
    expect(p.onViewportChange).toHaveBeenCalledWith('tablet')
  })

  it('should leave the download out while there is no page', async () => {
    const { user } = render(<CanvasChromeCompact {...props({ onDownload: undefined })} />)

    await user.click(screen.getByRole('button', { name: 'More' }))

    expect(await screen.findByRole('menuitem', { name: 'Reload' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Download as image' })).not.toBeInTheDocument()
  })
})
