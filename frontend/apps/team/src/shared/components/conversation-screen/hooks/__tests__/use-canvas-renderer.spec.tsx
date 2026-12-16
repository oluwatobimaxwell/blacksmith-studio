import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, renderHook, screen, TestProviders, waitFor } from '@blacksmith/test-utils'
import type { ContentBlock, ConversationMessage } from '@blacksmith/ui-kit'
import { MOCK_CANVAS_HTML } from '@/__tests__/mocks/handlers'
import { useCanvasRenderer } from '@blacksmith/common/conversation-screen/hooks'

const wrapper = ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>

const MESSAGE = {
  id: 'm1',
  senderId: 'agent:maya',
  contentBlocks: [],
  createdAt: '2026-08-15T00:00:00Z',
} as ConversationMessage

function canvasBlock(input: Record<string, unknown>): ContentBlock {
  return { type: 'tool_use', id: 'toolu_1', name: 'render_canvas', input }
}

function renderBlock(
  block: ContentBlock,
  caller?: Parameters<typeof useCanvasRenderer>[0],
  send?: Parameters<typeof useCanvasRenderer>[1],
) {
  const { result } = renderHook(() => useCanvasRenderer(caller, send), {
    wrapper,
  })
  const node = result.current.renderToolUse(block as Extract<ContentBlock, { type: 'tool_use' }>, MESSAGE)
  if (node) render(<>{node}</>)
  return node
}

describe('useCanvasRenderer', () => {
  it('should show the view as a card rather than run it in the bubble', () => {
    /* A thread is passing the view by. The card names it; the page
     * runs full size once the reader opens it. */
    renderBlock(
      canvasBlock({
        canvas_id: 'c1',
        title: 'Service topology',
        summary: 'How the pieces talk',
      }),
    )
    expect(screen.getByText('Service topology')).toBeInTheDocument()
    expect(screen.getByText('How the pieces talk')).toBeInTheDocument()
    expect(screen.getByText(/runs sandboxed/)).toBeInTheDocument()
    expect(document.querySelector('iframe')).toBeNull()
  })

  it('should show a view being drawn as a busy card with its progress', () => {
    /* A grounded draw takes minutes. The reader sees the card it will
     * become, with what the agent is reading written on it. */
    renderBlock(
      canvasBlock({
        title: 'The settings page',
        drawing: true,
        progress: 'reading `theme.ts`',
      }),
    )
    expect(screen.getByText('The settings page')).toBeInTheDocument()
    expect(screen.getByText(/reading/)).toBeInTheDocument()
    expect(screen.getByText(/drawing…/)).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('should say which version the card is', () => {
    renderBlock(canvasBlock({ canvas_id: 'c1', title: 'Service topology', version: 3 }))
    expect(screen.getByLabelText('Version 3')).toHaveTextContent('v3')
  })

  it('should run the document only once the card is opened', async () => {
    function Harness() {
      const { renderToolUse, canvasModal } = useCanvasRenderer()
      return (
        <>
          {renderToolUse(
            canvasBlock({ canvas_id: 'c1', title: 'Service topology' }) as Extract<ContentBlock, { type: 'tool_use' }>,
            MESSAGE,
          )}
          {canvasModal}
        </>
      )
    }
    const { user } = render(<Harness />)
    expect(document.querySelector('iframe')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Open' }))

    const frame = await waitFor(() => screen.getByTitle('Service topology'))
    expect(frame.tagName).toBe('IFRAME')
    expect(frame.getAttribute('srcdoc')).toContain(MOCK_CANVAS_HTML)
    expect(frame.getAttribute('sandbox')).not.toContain('allow-same-origin')
  })

  it('should tell the reader when a view could not be drawn', () => {
    /* It used to render nothing at all, so the reply would discuss a
     * diagram the reader could not see and only the agent knew
     * anything had gone wrong — which is how a thread ends up with the
     * same view attempted four times over. */
    renderBlock(canvasBlock({ title: 'Topology', error: 'external scripts cannot load' }))
    expect(screen.getByText(/couldn’t be drawn/)).toBeInTheDocument()
  })

  it('should let the reader ask for it again', async () => {
    // Typed to the signature it stands in for: an untyped stub
    // infers a zero-argument mock, so asserting on the text it was
    // called with is asserting on a tuple that cannot have one.
    const send = vi.fn<(text: string) => Promise<void>>(async () => {})
    renderBlock(canvasBlock({ title: 'Topology', error: 'external scripts cannot load' }), undefined, send)
    screen.getByRole('button', { name: /Try again/ }).click()
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(String(send.mock.calls[0]?.[0])).toMatch(/draw it again/)
  })

  it('should offer no retry where the reader cannot send', () => {
    renderBlock(canvasBlock({ title: 'Topology', error: 'external scripts cannot load' }))
    expect(screen.queryByRole('button', { name: /Try again/ })).toBeNull()
  })

  it('should show nothing for a repeat the run already drew', () => {
    /* Not a failure: the view the reader was promised is further up
     * the thread, and a "couldn't be drawn" notice under it would be a
     * lie. */
    const node = renderBlock(canvasBlock({ title: 'Topology', already_rendered: true }))
    expect(node).toBeNull()
  })

  it('should leave other tools to the caller', () => {
    const caller = vi.fn(() => <span>plan card</span>)
    const block: ContentBlock = {
      type: 'tool_use',
      id: 'toolu_2',
      name: 'finalize_plan',
      input: {},
    }
    renderBlock(block, caller)
    expect(caller).toHaveBeenCalled()
    expect(screen.getByText('plan card')).toBeInTheDocument()
  })

  it('should claim canvas blocks before the caller sees them', () => {
    const caller = vi.fn(() => null)
    renderBlock(canvasBlock({ canvas_id: 'c1', title: 'Topology' }), caller)
    expect(caller).not.toHaveBeenCalled()
  })

  it('should not open the modal until the reader asks for it', () => {
    /* Nothing in a canvas executes on render, so a long thread never
     * accumulates running documents. */
    const { result } = renderHook(() => useCanvasRenderer(), { wrapper })
    render(<>{result.current.canvasModal}</>)
    expect(screen.queryByText(/view source/i)).not.toBeInTheDocument()
  })
})
