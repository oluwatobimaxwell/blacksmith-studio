/**
 * `Page` mostly arranges things, so this covers the two parts that can
 * be wrong rather than merely different: the close button, which does
 * something, and the breadcrumb slot, whose width decides whether a
 * custom bar can reach the right edge.
 */

import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Page } from './page'
import { PageWidthToggle } from './page-width-toggle'

describe('Page · close', () => {
  it('should not offer a way out unless the page has one', () => {
    /** Most pages are destinations in the rail. A × on one of those
     *  raises a question — closing to where? — that it cannot answer. */
    render(<Page title="Settings">body</Page>)

    expect(screen.queryByRole('button', { name: /close/i })).toBeNull()
  })

  it('should call back when it is closed', () => {
    const onClose = vi.fn()
    render(
      <Page title="Proof Sprint" onClose={onClose}>
        body
      </Page>,
    )

    screen.getByRole('button', { name: 'Close' }).click()

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('should let the page say what is being left', () => {
    /** "Close" alone is ambiguous on a page reached from three places. */
    render(
      <Page title="Proof Sprint" onClose={vi.fn()} closeLabel="Back to challenges">
        body
      </Page>,
    )

    expect(screen.getByRole('button', { name: 'Back to challenges' })).toBeInTheDocument()
  })

  it('should line the close up with the title it built', () => {
    /** A page that hands over its title has no right-hand content of
     *  its own, so the close belongs beside it rather than floating on
     *  a row above with nothing else in it. */
    render(
      <Page title="Challenges" onClose={vi.fn()}>
        body
      </Page>,
    )

    const close = screen.getByRole('button', { name: 'Close' })

    expect(close.closest('header')).not.toBeNull()
  })

  it('should keep out of a header the page brought itself', () => {
    /** A custom header may already carry a figure or actions on its
     *  right. The breadcrumb row is empty there by construction. */
    render(
      <Page header={<h1>Proof Sprint</h1>} onClose={vi.fn()}>
        body
      </Page>,
    )

    const close = screen.getByRole('button', { name: 'Close' })

    expect(close.closest('header')).toBeNull()
  })
})

describe('Page · breadcrumb slot', () => {
  it('should give a custom breadcrumb the whole line', () => {
    // A custom `breadcrumb` is often a whole bar — trail, position
    // counter, prev/next — that pushes its own tail to the right edge
    // with `flex` on the trail. Wrapping it in a shrink-to-fit box
    // left that tail stranded against the crumbs, and every page with
    // pagination in its top bar lost it to the middle of the line.
    render(<Page breadcrumb={<nav data-testid="bar">trail</nav>}>body</Page>)

    const slot = screen.getByTestId('bar').parentElement as HTMLElement

    expect(getComputedStyle(slot).flexGrow).toBe('1')
  })

  it('should let the close sit beside a full-width breadcrumb', () => {
    /** The slot growing must not push the close off the row. */
    render(
      <Page breadcrumb={<nav data-testid="bar">trail</nav>} onClose={vi.fn()}>
        body
      </Page>,
    )

    const row = screen.getByTestId('bar').parentElement?.parentElement
    const close = screen.getByRole('button', { name: 'Close' })

    expect(row).toContainElement(close)
  })

  it('should render a footer outside the content rail', () => {
    // The rail is max-width and padded. A save bar rendered inside it
    // reads as one more block in the column; the point of the slot is
    // that it spans the page and sits on the floor.
    render(
      <Page footer={<div data-testid="bar">save</div>}>
        <p data-testid="body">body</p>
      </Page>,
    )

    const rail = screen.getByTestId('body').closest('section') as HTMLElement

    expect(rail).not.toContainElement(screen.getByTestId('bar'))
  })

  it('should leave a footerless page as the bare content rail', () => {
    // Every existing page in the app renders through here, so the
    // slot must not add a wrapper to one that does not use it.
    const { container } = render(
      <Page>
        <p>body</p>
      </Page>,
    )

    expect((container.firstChild as HTMLElement).tagName).toBe('SECTION')
  })

  it('should wrap the rail only when there is a footer to place', () => {
    const { container } = render(
      <Page footer={<div>save</div>}>
        <p>body</p>
      </Page>,
    )

    expect((container.firstChild as HTMLElement).tagName).toBe('DIV')
  })

  it('should render a hero above and outside the content rail', () => {
    // A hero has to bleed to the viewport while the rail stays a
    // max-width column, so it cannot live inside it.
    render(
      <Page hero={<div data-testid="stage">hero</div>}>
        <p data-testid="body">body</p>
      </Page>,
    )

    const rail = screen.getByTestId('body').closest('section') as HTMLElement

    expect(rail).not.toContainElement(screen.getByTestId('stage'))
    expect(screen.getByTestId('stage').compareDocumentPosition(rail) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

describe('Page · widen', () => {
  it('should offer no width button unless the page asks for one', () => {
    render(<Page breadcrumbItems={[{ label: 'Sprints' }]}>Body</Page>)

    expect(screen.queryByRole('button', { name: /width/i })).not.toBeInTheDocument()
  })

  it('should widen to the whole screen and back, and remember it', async () => {
    localStorage.clear()
    const { default: userEvent } = await import('@testing-library/user-event')
    const user = userEvent.setup()
    const { unmount } = render(
      <Page widenKey="test" breadcrumbItems={[{ label: 'Sprints' }]}>
        Body
      </Page>,
    )

    await user.click(screen.getByRole('button', { name: 'Use the full screen width' }))
    expect(screen.getByRole('button', { name: 'Back to normal width' })).toHaveAttribute('aria-pressed', 'true')
    unmount()

    render(
      <Page widenKey="test" breadcrumbItems={[{ label: 'Sprints' }]}>
        Body
      </Page>,
    )
    expect(screen.getByRole('button', { name: 'Back to normal width' })).toBeInTheDocument()
  })

  it('should put its width button only where the page places it, when it places it itself', async () => {
    localStorage.clear()
    const { default: userEvent } = await import('@testing-library/user-event')
    render(
      <Page widenKey="own" hasOwnWidthToggle breadcrumbItems={[{ label: 'Sprints' }]}>
        <PageWidthToggle />
      </Page>,
    )

    expect(screen.getAllByRole('button', { name: 'Use the full screen width' })).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Use the full screen width' }))
    expect(screen.getByRole('button', { name: 'Back to normal width' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('should draw no placed width button on a page that cannot be widened', () => {
    render(
      <Page breadcrumbItems={[{ label: 'Sprints' }]}>
        <PageWidthToggle />
      </Page>,
    )

    expect(screen.queryByRole('button', { name: /width/i })).not.toBeInTheDocument()
  })
})

describe('Page · empty', () => {
  it('should show only its content, with no breadcrumb or header, while empty', () => {
    render(
      <Page isEmpty breadcrumbItems={[{ label: 'Harbour' }, { label: 'Docs' }]} title="Docs">
        <p>Nothing written yet</p>
      </Page>,
    )

    expect(screen.getByText('Nothing written yet')).toBeInTheDocument()
    expect(screen.queryByText('Harbour')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Docs' })).toBeNull()
  })

  it('should show its breadcrumb once it has something on it', () => {
    render(
      <Page breadcrumbItems={[{ label: 'Harbour' }, { label: 'Docs' }]}>
        <p>A doc</p>
      </Page>,
    )

    expect(screen.getByText('Harbour')).toBeInTheDocument()
  })
})
