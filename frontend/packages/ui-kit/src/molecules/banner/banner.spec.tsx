import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { Banner } from './banner'

describe('Banner', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders title + description + action', () => {
    render(
      <Banner title="Heads up" description="Something is happening" action={<button type="button">Do it</button>} />,
    )
    expect(screen.getByText('Heads up')).toBeInTheDocument()
    expect(screen.getByText('Something is happening')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Do it' })).toBeInTheDocument()
  })

  it('renders without an icon, description, or action', () => {
    // Banner should compose cleanly with just a title — the three
    // optional slots are genuinely optional, not de-facto required.
    render(<Banner title="Just a heading" />)
    expect(screen.getByText('Just a heading')).toBeInTheDocument()
  })

  it('renders the icon slot when provided', () => {
    render(<Banner title="With icon" icon={<span data-testid="banner-icon">★</span>} />)
    expect(screen.getByTestId('banner-icon')).toBeInTheDocument()
  })

  /* The layout rules below are responsive, and a test environment
   * resolves no media queries — so what these read is the *base*
   * declaration, which is exactly the narrow-screen case in question. */
  const root = (c: HTMLElement) => c.querySelector('section') as HTMLElement

  it('should stack a card so the action clears the text', () => {
    /* The bug this exists for: everything stayed on one row at every
     * width. `wrap` was set, but the text column carries `flex={1}
     * minW={0}` and so gave up its own width rather than pushing
     * anything to a second line — on a phone that left a full-width
     * button beside a column about three words wide, with the title
     * broken over three lines. */
    const { container } = render(
      <Banner
        title="Ask Adaeze about this sprint"
        description="Engineering Manager · ask about the plan."
        action={<button type="button">Ask Adaeze</button>}
      />,
    )

    expect(getComputedStyle(root(container)).flexDirection).toBe('column')
  })

  it('should keep a strip on one row', () => {
    /* A strip is a compact top-of-app bar whose text is already
     * clamped to one line. Stacking it would be chrome growing to
     * three rows on a phone to announce something about the page
     * underneath it. */
    const { container } = render(
      <Banner surface="strip" title="Reconnect GitHub" action={<button type="button">Reconnect</button>} />,
    )

    expect(getComputedStyle(root(container)).flexDirection).toBe('row')
  })

  it('should keep the icon with the text when it stacks', () => {
    /* The icon belongs to the words, not to the row: when the action
     * drops below, those two stay together on the line above. */
    render(
      <Banner
        title="With icon"
        icon={<span data-testid="banner-icon">★</span>}
        action={<button type="button">Go</button>}
      />,
    )
    const icon = screen.getByTestId('banner-icon')
    const button = screen.getByRole('button', { name: 'Go' })

    expect(icon.closest('section') === button.closest('section')).toBe(true)
    // ...but not inside the same group: the action is a sibling of the
    // icon-and-text block, which is what lets it wrap away from them.
    expect(button.parentElement?.contains(icon)).toBe(false)
  })

  it('should not offer a dismiss unless the banner takes one', () => {
    /** Opt-in: a banner explaining why something is broken is the
     *  answer to a question the reader is about to ask, and hiding it
     *  leaves them wondering why the agents went quiet. */
    render(<Banner title="Budget spent" />)

    expect(screen.queryByRole('button', { name: /dismiss/i })).toBeNull()
  })

  it('should call back when dismissed', () => {
    const onDismiss = vi.fn()
    render(<Banner title="Proof Sprint is open" onDismiss={onDismiss} />)

    screen.getByRole('button', { name: 'Dismiss' }).click()

    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('should keep the action alongside the dismiss', () => {
    /** They are different decisions — one acts on the banner, the
     *  other puts it away — so hiding either behind the other would
     *  make the reader pick before they have read it. */
    render(<Banner title="Proof Sprint is open" action={<button type="button">Enter</button>} onDismiss={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Enter' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeInTheDocument()
  })

  it('should stay silent unless it asks to be announced', () => {
    /** A banner that is on screen from the first paint is read in
     *  order like the rest of the page; making every banner a live
     *  region would talk over whatever the reader is doing. */
    render(<Banner title="Reconnect GitHub" />)

    expect(screen.queryByRole('status')).toBeNull()
  })

  it('should put the live region in place before the words', () => {
    /** The bug this exists for: a live region announces what
     *  *changes* inside it, so one that enters the document with its
     *  text already in place is a coin flip — some readers speak it,
     *  others take it for page content that was always there. The
     *  region has to land empty. */
    render(<Banner announce title="Sprint 03 is done" />)

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(screen.getByText('Sprint 03 is done')).toBeInTheDocument()
  })

  it('should announce itself once it is in place', async () => {
    render(<Banner announce title="Sprint 03 is done" description="Wrap it up" />)

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Sprint 03 is done'))
    expect(screen.getByRole('status')).toHaveTextContent('Wrap it up')
  })

  it('should not leave the reader two copies of the same sentence', async () => {
    /** Spoken and then taken back out: a screen reader browsing the
     *  page afterwards should meet the banner once, not find the
     *  announcement sitting beside it. */
    vi.useFakeTimers()
    render(<Banner announce title="Sprint 03 is done" />)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(screen.getByRole('status')).toHaveTextContent('Sprint 03 is done')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    expect(screen.getAllByText('Sprint 03 is done')).toHaveLength(1)
  })
})
