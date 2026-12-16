import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { sessionTarget } from '@/api/hooks/chat'
import { useReviewIssues } from '../hooks/use-review-issues'
import { ReviewIssuesMenu } from '../components/review-issues-menu'

const { reviews } = vi.hoisted(() => ({ reviews: { code: [] as unknown[], design: [] as unknown[] } }))

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatCodeReview: () => ({ notes: reviews.code, isLoading: false }),
  useChatDesignReview: () => ({ state: { notes: reviews.design }, isLoading: false }),
}))

const code = (id: string, state: string, text: string) => ({
  id,
  state,
  text,
  path: 'src/app.ts',
  start_line: 4,
  end_line: 4,
})
const design = (id: string, state: string, text: string) => ({
  id,
  state,
  text,
  page_url: 'https://x.dev/cart',
  width: 'phone',
  created_at: '2026-12-01T00:00:00Z',
})

function Menu({
  added = [],
  addCode = vi.fn(),
  addDesign = vi.fn(),
}: {
  added?: { id: string }[]
  addCode?: () => void
  addDesign?: () => void
}) {
  const issues = useReviewIssues({
    target: sessionTarget('p1', 's1'),
    added,
    addCodeNotes: addCode,
    addDesignNotes: addDesign,
  })
  return <ReviewIssuesMenu issues={issues} />
}

describe('ReviewIssuesMenu', () => {
  it('should count the notes not resolved and add one to the message with a click', async () => {
    reviews.code = [code('c1', 'open', 'Handle the empty list.'), code('c2', 'resolved', 'Done.')]
    reviews.design = [design('d1', 'addressed', 'The button is cut off.')]
    const addCode = vi.fn()
    render(<Menu addCode={addCode} />)

    await userEvent.click(screen.getByRole('button', { name: 'Review notes, 2 not resolved' }))
    expect(screen.queryByText('Done.')).toBeNull()
    expect(screen.getByText('/cart')).toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: 'Add to the message: Handle the empty list.' }))

    expect(addCode).toHaveBeenCalledWith(['c1'])
  })

  it('should add all the ones not yet added at once, and mark those already added', async () => {
    reviews.code = [code('c1', 'open', 'Handle the empty list.')]
    reviews.design = [design('d1', 'open', 'The button is cut off.'), design('d2', 'open', 'Spacing.')]
    const addCode = vi.fn()
    const addDesign = vi.fn()
    render(<Menu added={[{ id: 'd1' }]} addCode={addCode} addDesign={addDesign} />)

    await userEvent.click(screen.getByRole('button', { name: 'Review notes, 3 not resolved' }))
    expect(await screen.findByRole('button', { name: 'The button is cut off., added' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Add all' }))

    expect(addCode).toHaveBeenCalledWith(['c1'])
    expect(addDesign).toHaveBeenCalledWith(['d2'])
  })

  it('should stay out of the tray while every note is resolved', () => {
    reviews.code = [code('c1', 'resolved', 'Done.')]
    reviews.design = []
    render(<Menu />)

    expect(screen.queryByRole('button', { name: /Review notes/ })).toBeNull()
  })
})
