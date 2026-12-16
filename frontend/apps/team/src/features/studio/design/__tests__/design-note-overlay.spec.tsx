import { taskTarget } from '@/api/hooks/chat'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, waitForElementToBeRemoved } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { DesignNoteOverlay } from '../components/view/design-note-overlay'
import { useDesignModes } from '../hooks/use-design-modes'
import { useDesignNoteComposer } from '../hooks/use-design-note-composer'
import type { FrameAgentLink } from '../utils/snip'

const { review, write, send, capture, crop } = vi.hoisted(() => ({
  crop: vi.fn(),
  review: { current: { can_review: true, notes: [] as unknown[], reviews: [] as unknown[] } },
  write: vi.fn(),
  send: vi.fn((_file: File, callbacks?: { onSuccess?: (uploadId: string) => void }) => callbacks?.onSuccess?.('up-1')),
  capture: vi.fn(),
}))

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  usePostChatMessage: () => ({ send: vi.fn() }),
  useChatDesignReview: () => ({ state: review.current, isLoading: false }),
  useWriteDesignNote: () => ({ mutate: write, isPending: false }),
  useGiveDesignReview: () => ({ mutate: vi.fn(), isPending: false }),
}))
vi.mock('@/shared/hooks', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useDirectUpload: () => ({ send, reset: vi.fn() }),
}))
vi.mock('../utils/snip', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  canCaptureTab: () => true,
  bestSnipSource: () => ({ kind: 'element', capture }),
  cropFrame: crop,
}))

// jsdom has no PointerEvent; without one the events carry no coordinates or button.
beforeAll(() => {
  if (!window.PointerEvent) {
    class PointerEventFake extends MouseEvent {
      pointerId: number
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init)
        this.pointerId = init.pointerId ?? 0
      }
    }
    window.PointerEvent = PointerEventFake as unknown as typeof PointerEvent
  }
})

const FRAME = { left: 0, top: 0, width: 800, height: 600 }

/** Drags out a part of the page on the snip overlay. */
function drag(from: [number, number], to: [number, number]) {
  const overlay = screen.getByLabelText('Drag over the part of the page to snip')
  overlay.getBoundingClientRect = () => FRAME as DOMRect
  overlay.setPointerCapture = vi.fn()
  fireEvent.pointerDown(overlay, { clientX: from[0], clientY: from[1], button: 0, pointerId: 1 })
  fireEvent.pointerMove(overlay, { clientX: to[0], clientY: to[1], pointerId: 1 })
  fireEvent.pointerUp(overlay, { clientX: to[0], clientY: to[1], pointerId: 1 })
}

function Overlay({
  canSnip = true,
  agent = null,
  onSetup,
}: {
  canSnip?: boolean
  agent?: FrameAgentLink | null
  onSetup?: () => void
}) {
  const composer = useDesignNoteComposer(
    taskTarget('t1'),
    { address: 'https://staging.example.com/login', width: 'phone' },
    agent,
  )
  const modes = useDesignModes(composer, canSnip)
  return (
    <>
      <iframe title="Test environment" data-design-frame="" />
      <DesignNoteOverlay target={taskTarget('t1')} composer={composer} modes={modes} onSetup={onSetup} />
    </>
  )
}

describe('DesignNoteOverlay', () => {
  beforeEach(() => {
    review.current = { can_review: true, notes: [], reviews: [] }
    write.mockReset()
    send.mockClear()
    capture.mockReset().mockResolvedValue({ canvas: {}, box: FRAME })
    crop.mockReset().mockResolvedValue(new File(['x'], 'snip.png', { type: 'image/png' }))
    URL.createObjectURL = vi.fn(() => 'blob:shot')
    URL.revokeObjectURL = vi.fn()
  })

  it('should open the composer over the page from the floating bar, saying where the note is kept', async () => {
    render(<Overlay />)

    await userEvent.click(screen.getByRole('button', { name: 'Note' }))

    expect(screen.getByText('New note on /login · Phone')).toBeInTheDocument()
    expect(screen.queryByRole('toolbar', { name: 'Design review' })).toBeNull()
  })

  it('should add the note with the page and width open in the frame', async () => {
    render(<Overlay />)

    await userEvent.click(screen.getByRole('button', { name: 'Note' }))
    await userEvent.type(screen.getByRole('textbox'), 'The heading wraps.')
    await userEvent.click(screen.getByRole('button', { name: 'Add note' }))

    await waitFor(() =>
      expect(write).toHaveBeenCalledWith(
        { text: 'The heading wraps.', page_url: 'https://staging.example.com/login', width: 'phone' },
        expect.anything(),
      ),
    )
  })

  it('should open a pasted screenshot to draw on, and send it with the note', async () => {
    render(<Overlay />)
    await userEvent.click(screen.getByRole('button', { name: 'Note' }))

    fireEvent.paste(screen.getByRole('textbox'), {
      clipboardData: { files: [new File(['x'], 'shot.png', { type: 'image/png' })] },
    })
    expect(await screen.findByText('Draw on the screenshot')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitForElementToBeRemoved(() => screen.queryByText('Draw on the screenshot'))
    expect(screen.getByRole('img', { name: 'Screenshot for this note' })).toBeInTheDocument()

    await userEvent.type(screen.getByRole('textbox'), 'Cut off.')
    await userEvent.click(screen.getByRole('button', { name: 'Add note' }))

    await waitFor(() =>
      expect(write).toHaveBeenCalledWith(
        expect.objectContaining({ text: 'Cut off.', source_upload_id: 'up-1', picture_upload_id: null }),
        expect.anything(),
      ),
    )
  })

  it('should snip the part dragged out on the live page, and open the composer with it to draw on', async () => {
    render(<Overlay />)

    await userEvent.click(screen.getByRole('button', { name: 'Snip' }))
    expect(screen.queryByRole('toolbar', { name: 'Design review' })).toBeNull()
    drag([100, 80], [300, 200])

    await waitFor(() =>
      expect(crop).toHaveBeenCalledWith({ canvas: {}, box: FRAME }, { left: 100, top: 80, width: 200, height: 120 }),
    )
    expect(await screen.findByText('Draw on the screenshot')).toBeInTheDocument()
    expect(screen.queryByLabelText('Drag over the part of the page to snip')).toBeNull()
    expect(screen.getByText('New note on /login · Phone')).toBeInTheDocument()
  })

  it('should ask for one more click when the browser wants a fresh gesture, keeping the part chosen', async () => {
    capture.mockRejectedValueOnce(Object.assign(new Error('Needs a gesture'), { name: 'InvalidStateError' }))
    render(<Overlay />)

    await userEvent.click(screen.getByRole('button', { name: 'Snip' }))
    drag([100, 80], [300, 200])
    await userEvent.click(await screen.findByRole('button', { name: 'Snip it' }))

    await waitFor(() =>
      expect(crop).toHaveBeenCalledWith(expect.anything(), { left: 100, top: 80, width: 200, height: 120 }),
    )
  })

  it('should take a dismissed share prompt quietly, and Escape puts the overlay away', async () => {
    capture.mockRejectedValueOnce(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' }))
    render(<Overlay />)

    await userEvent.click(screen.getByRole('button', { name: 'Snip' }))
    drag([100, 80], [300, 200])
    await waitFor(() => expect(screen.queryByLabelText('Drag over the part of the page to snip')).toBeNull())
    expect(screen.queryByText('Could not snip the page')).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Snip' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByLabelText('Drag over the part of the page to snip')).toBeNull()
    expect(capture).toHaveBeenCalledTimes(1)
  })

  it('should offer no snip where the page is not in the frame', () => {
    render(<Overlay canSnip={false} />)

    expect(screen.queryByRole('button', { name: 'Snip' })).toBeNull()
  })

  it('should put the note away on Escape, keeping the draft', async () => {
    render(<Overlay />)
    await userEvent.click(screen.getByRole('button', { name: 'Note' }))
    await userEvent.type(screen.getByRole('textbox'), 'Half a thought')

    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('toolbar', { name: 'Design review' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Note' }))

    expect(screen.getByRole('textbox')).toHaveValue('Half a thought')
  })

  it('should show nothing to someone who cannot review the design', () => {
    review.current = { can_review: false, notes: [], reviews: [] }
    render(<Overlay />)

    expect(screen.queryByRole('toolbar', { name: 'Design review' })).toBeNull()
  })

  it('should offer how to set the site up for picking while its script is missing, even to someone who cannot review', async () => {
    review.current = { can_review: false, notes: [], reviews: [] }
    const onSetup = vi.fn()
    render(<Overlay onSetup={onSetup} />)

    await userEvent.click(screen.getByRole('button', { name: /Set up picking/ }))

    expect(onSetup).toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: /Note/ })).toBeNull()
  })

  describe('picking an element', () => {
    const element = {
      selector: 'form > button.primary',
      text: 'Sign in',
      width: 120,
      height: 40,
      component: 'SignInForm',
    }
    const agent = (pick: FrameAgentLink['pick']): FrameAgentLink => ({
      isReady: true,
      canPick: true,
      snip: vi.fn(),
      pick,
      unpick: vi.fn(),
    })

    it('should offer Pick only on a page whose script can pick', () => {
      const { unmount } = render(<Overlay />)
      expect(screen.queryByRole('button', { name: 'Pick' })).toBeNull()
      unmount()

      render(<Overlay agent={agent(vi.fn())} />)
      expect(screen.getByRole('button', { name: 'Pick' })).toBeInTheDocument()
    })

    it('should open the note with the element picked and its picture, not the drawing step, and send it with the note', async () => {
      render(
        <Overlay
          agent={agent(async () => ({ png: new ArrayBuffer(4), element, area: { x: 0, y: 0, width: 10, height: 10 } }))}
        />,
      )

      await userEvent.click(screen.getByRole('button', { name: 'Pick' }))
      expect(await screen.findByText('<SignInForm>')).toBeInTheDocument()
      expect(screen.getByRole('img', { name: 'Screenshot for this note' })).toBeInTheDocument()
      expect(screen.queryByText('Draw on the screenshot')).toBeNull()

      await userEvent.type(screen.getByRole('textbox'), 'Too small.')
      await userEvent.click(screen.getByRole('button', { name: 'Add note' }))

      await waitFor(() =>
        expect(write).toHaveBeenCalledWith(
          expect.objectContaining({ text: 'Too small.', element, source_upload_id: 'up-1' }),
          expect.anything(),
        ),
      )
    })

    it('should say what is being picked, and stop quietly when cancelled', async () => {
      const link = agent(() => new Promise(() => {}))
      render(<Overlay agent={link} />)

      await userEvent.click(screen.getByRole('button', { name: 'Pick' }))
      expect(screen.getByText('Click an element on the page to note it')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /^Pick/ })).toHaveAttribute('aria-pressed', 'true')

      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

      expect(link.unpick).toHaveBeenCalled()
      expect(screen.queryByText('Click an element on the page to note it')).toBeNull()
    })
  })
})
