import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { RichTextField } from './rich-text-field'

describe('RichTextField', () => {
  it('should show its markdown as it will read, under its label', async () => {
    render(<RichTextField label="Description" value={'## The role\n\nShip **payments**.'} onChange={vi.fn()} />)

    expect(screen.getByText('Description')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'The role' })).toBeInTheDocument()
    expect(screen.getByText('payments').tagName).toBe('STRONG')
  })

  it('should put back a value the form resets, without reporting it as an edit', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<RichTextField label="Description" value="First draft" onChange={onChange} />)
    await screen.findByText('First draft')

    rerender(<RichTextField label="Description" value="Saved text" onChange={onChange} />)

    expect(await screen.findByText('Saved text')).toBeInTheDocument()
    expect(screen.queryByText('First draft')).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should show its error in place of its helper', () => {
    render(
      <RichTextField
        label="Description"
        helper="Say what the work is."
        error="Add a description."
        value=""
        onChange={vi.fn()}
      />,
    )

    expect(screen.getByText('Add a description.')).toBeInTheDocument()
    expect(screen.queryByText('Say what the work is.')).not.toBeInTheDocument()
  })
})
