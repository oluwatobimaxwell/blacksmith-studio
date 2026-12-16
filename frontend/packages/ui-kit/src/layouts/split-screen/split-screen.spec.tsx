/**
 * Which side the panel is on.
 *
 * It was right-only, which is what a detail view opened off a list
 * wants. A file tree beside a file wants the other side, and putting
 * the tree on the right instead would have been the layout bending to
 * the component.
 */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SplitScreen } from './split-screen'

function split(placement?: 'left' | 'right') {
  const { container } = render(
    <SplitScreen isOpen placement={placement} right={<div data-testid="panel">tree</div>}>
      <div data-testid="content">file</div>
    </SplitScreen>,
  )
  return container
}

/** Panel and content in the order the DOM has them. */
function order(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('[data-testid="panel"], [data-testid="content"]')).map(
    (el) => el.getAttribute('data-testid') ?? '',
  )
}

describe('SplitScreen placement', () => {
  it('should put the panel after the content by default', () => {
    expect(order(split())).toEqual(['content', 'panel'])
  })

  it('should put the panel before the content on the left', () => {
    // Order in the DOM is order on screen here, so this is the
    // placement rather than a proxy for it.
    expect(order(split('left'))).toEqual(['panel', 'content'])
  })

  it('should render both panes whichever side the panel is on', () => {
    split('left')

    expect(screen.getByTestId('panel')).toBeInTheDocument()
    expect(screen.getByTestId('content')).toBeInTheDocument()
  })

  it('should keep the resize handle for a left panel', () => {
    split('left')

    expect(screen.getByRole('separator', { name: /resize panel/i })).toBeInTheDocument()
  })
})

describe('SplitScreen full width', () => {
  it('should fold the content away behind a full panel, with no resize handle', () => {
    render(
      <SplitScreen isOpen isFull right={<div data-testid="panel">tabs</div>}>
        <button type="button">Send</button>
      </SplitScreen>,
    )

    expect(screen.queryByRole('button', { name: 'Send' })).not.toBeInTheDocument()
    expect(screen.queryByRole('separator', { name: /resize panel/i })).not.toBeInTheDocument()
    expect(screen.getByTestId('panel')).toBeVisible()
  })
})
