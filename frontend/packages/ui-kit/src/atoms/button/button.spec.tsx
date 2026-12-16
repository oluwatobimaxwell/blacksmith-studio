import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Button } from './button'

describe('Button', () => {
  it('should render the children as the accessible label', () => {
    render(<Button>Open sprint</Button>)
    expect(screen.getByRole('button', { name: 'Open sprint' })).toBeInTheDocument()
  })

  it('should fire onClick when clicked', async () => {
    const onClick = vi.fn()
    const { user } = render(<Button onClick={onClick}>Click</Button>)
    await user.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('should not fire onClick when disabled', async () => {
    const onClick = vi.fn()
    const { user } = render(
      <Button isDisabled onClick={onClick}>
        Disabled
      </Button>,
    )
    await user.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('should forward a ref to the underlying button element', () => {
    const ref = createRef<HTMLButtonElement>()
    render(<Button ref={ref}>Hi</Button>)
    expect(ref.current).toBeInstanceOf(HTMLButtonElement)
  })

  it('should come in an extra small size, below small', () => {
    render(
      <>
        <Button size="xs">Extra small</Button>
        <Button size="sm">Small</Button>
      </>,
    )

    expect(getComputedStyle(screen.getByRole('button', { name: 'Extra small' })).height).toBe('28px')
    expect(getComputedStyle(screen.getByRole('button', { name: 'Small' })).height).toBe('32px')
  })

  it('should match snapshot', () => {
    const { container } = render(<Button>Snap</Button>)
    expect(container.firstChild).toMatchSnapshot()
  })
})
