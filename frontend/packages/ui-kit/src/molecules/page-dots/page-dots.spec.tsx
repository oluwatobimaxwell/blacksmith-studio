import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { PageDots } from './page-dots'

describe('PageDots', () => {
  it('should mark the current page and jump to another', async () => {
    const onSelect = vi.fn()
    const { user } = render(<PageDots count={3} currentIndex={1} onSelect={onSelect} />)

    expect(screen.getByRole('button', { name: 'Go to slide 2' })).toHaveAttribute('aria-current', 'step')
    await user.click(screen.getByRole('button', { name: 'Go to slide 3' }))

    expect(onSelect).toHaveBeenCalledWith(2)
  })

  it('should fill only the current dot when the pages move on by themselves', () => {
    render(<PageDots count={3} currentIndex={1} onSelect={vi.fn()} progressMs={1000} />)

    expect(screen.getByRole('button', { name: 'Go to slide 2' }).childElementCount).toBe(1)
    expect(screen.getByRole('button', { name: 'Go to slide 1' }).childElementCount).toBe(0)
  })

  it('should draw nothing for a single page', () => {
    render(<PageDots count={1} currentIndex={0} onSelect={vi.fn()} />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
