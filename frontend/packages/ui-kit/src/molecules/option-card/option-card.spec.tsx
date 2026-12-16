import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { OptionCard } from './option-card'

describe('OptionCard', () => {
  it('should show a recommendation rather than only accept one', () => {
    // `isRecommended` was in the props and nowhere in the render: it
    // fell into `...rest` and was spread onto the DOM node. The one
    // caller in the app had been declaring a recommendation that never
    // reached the screen.
    render(<OptionCard title="Chat" isRecommended onClick={vi.fn()} />)

    expect(screen.getByText(/recommended/i)).toBeInTheDocument()
  })

  it('should say nothing when there is nothing to recommend', () => {
    render(<OptionCard title="Chat" onClick={vi.fn()} />)

    expect(screen.queryByText(/recommended/i)).not.toBeInTheDocument()
  })

  it('should let an explicit badge win the slot', () => {
    // A caller that has something specific to say there means it.
    render(<OptionCard title="Chat" isRecommended badge={<span>Beta</span>} />)

    expect(screen.getByText('Beta')).toBeInTheDocument()
    expect(screen.queryByText(/recommended/i)).not.toBeInTheDocument()
  })

  it('should still be the control it was', () => {
    const onClick = vi.fn()
    render(<OptionCard title="Chat" isRecommended onClick={onClick} />)

    screen.getByRole('button', { name: /chat/i }).click()

    expect(onClick).toHaveBeenCalled()
  })
})
