import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { CanvasAttachment } from '@blacksmith/api'
import { AttachedCanvasList } from '../attached-canvas-list'

function attachment(overrides: Partial<CanvasAttachment> = {}) {
  return {
    id: 'att-1',
    canvas: {
      id: 'canvas-1',
      title: 'Service topology',
      summary: 'How the pieces talk',
      design_width: 900,
      byte_size: 400,
      created_at: '2026-08-15T00:00:00Z',
    },
    sprint: 'sprint-1',
    task: null,
    attached_by_agent_slug: 'maya',
    attached_by_name: 'maya',
    created_at: '2026-08-15T00:00:00Z',
    ...overrides,
  } as CanvasAttachment
}

describe('AttachedCanvasList', () => {
  it('should name every view filed here', () => {
    render(<AttachedCanvasList attachments={[attachment()]} onOpen={() => {}} />)
    expect(screen.getByText('Service topology')).toBeInTheDocument()
  })

  it('should say who filed it', () => {
    /* A view drawn by a teammate and one the reader kept themselves
     * are different things to come across on a sprint. */
    render(<AttachedCanvasList attachments={[attachment()]} onOpen={() => {}} />)
    expect(screen.getByText('maya')).toBeInTheDocument()
  })

  it('should open the view when the line is clicked', () => {
    const onOpen = vi.fn()
    render(<AttachedCanvasList attachments={[attachment()]} onOpen={onOpen} />)
    screen.getByText('Service topology').click()
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('should say so when nothing is filed here', () => {
    render(<AttachedCanvasList attachments={[]} onOpen={() => {}} emptyLabel="No views yet." />)
    expect(screen.getByText('No views yet.')).toBeInTheDocument()
  })

  it('should offer no way to unfile when the reader may not', () => {
    /* A menu of one disabled item is worse than no menu. */
    render(<AttachedCanvasList attachments={[attachment()]} onOpen={() => {}} />)
    expect(screen.queryByRole('button', { name: /actions/ })).not.toBeInTheDocument()
  })

  it('should offer to unfile when the reader may', () => {
    render(<AttachedCanvasList attachments={[attachment()]} onOpen={() => {}} onDetach={() => {}} />)
    expect(screen.getByRole('button', { name: /actions/ })).toBeInTheDocument()
  })

  it('should ask before unfiling anything', async () => {
    /* "Remove" reads as deletion even though it deletes nothing, and a
     * kebab item one pixel from the wrong row should not be the last
     * step before something disappears. */
    const onDetach = vi.fn()
    render(<AttachedCanvasList attachments={[attachment()]} onOpen={() => {}} onDetach={onDetach} />)
    screen.getByRole('button', { name: /actions/ }).click()
    ;(await screen.findByText('Remove from here')).click()
    expect(onDetach).not.toHaveBeenCalled()
    expect(await screen.findByText(/Remove this view/)).toBeInTheDocument()
  })

  it('should name the view it is about to unfile', async () => {
    render(<AttachedCanvasList attachments={[attachment()]} onOpen={() => {}} onDetach={() => {}} />)
    screen.getByRole('button', { name: /actions/ }).click()
    ;(await screen.findByText('Remove from here')).click()
    expect(await screen.findByText(/stays in the conversation/)).toBeInTheDocument()
  })

  it('should unfile once the reader confirms', async () => {
    const onDetach = vi.fn()
    render(<AttachedCanvasList attachments={[attachment()]} onOpen={() => {}} onDetach={onDetach} />)
    screen.getByRole('button', { name: /actions/ }).click()
    ;(await screen.findByText('Remove from here')).click()
    ;(await screen.findByRole('button', { name: 'Remove' })).click()
    expect(onDetach).toHaveBeenCalledTimes(1)
  })
})
