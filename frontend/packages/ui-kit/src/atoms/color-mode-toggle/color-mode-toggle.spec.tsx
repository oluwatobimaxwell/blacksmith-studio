import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { ColorModeToggle } from './color-mode-toggle'

describe('ColorModeToggle', () => {
  it('should render an icon button', () => {
    render(<ColorModeToggle />)
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('should expose an aria-label that reflects intended action', () => {
    render(<ColorModeToggle />)
    const btn = screen.getByRole('button')
    // Either "Switch to light mode" or "Switch to dark mode" depending on current
    expect(btn).toHaveAccessibleName(/Switch to (light|dark) mode/)
  })

  it('should toggle the aria-label when clicked', async () => {
    const { user } = render(<ColorModeToggle />)
    const btn = screen.getByRole('button')
    const before = btn.getAttribute('aria-label')
    await user.click(btn)
    const after = screen.getByRole('button').getAttribute('aria-label')
    expect(after).not.toBe(before)
  })

  it('should accept a size prop', () => {
    render(<ColorModeToggle size="lg" />)
    expect(screen.getByRole('button')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<ColorModeToggle />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
