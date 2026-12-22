import { describe, expect, it, vi } from 'vitest'
import { fireEvent } from '@testing-library/react'
import { render, screen } from '@blacksmith/test-utils'
import { PictureCard } from './picture-card'

describe('PictureCard', () => {
  it('should show the title and its grey word, and be picked as one button', () => {
    const onClick = vi.fn()
    render(<PictureCard picture={<span />} title="How webhooks work" end="Dec 18" onClick={onClick} />)
    expect(screen.getByText('Dec 18')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'How webhooks work' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('should name what it is at its foot when the picture holds the title, and still be named by the title', () => {
    render(
      <PictureCard picture={<span />} title="Add evidence uploads" label="Ticket" end="LDG-102" onClick={vi.fn()} />,
    )
    expect(screen.getByText('Ticket')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add evidence uploads' })).toBeInTheDocument()
  })
})
