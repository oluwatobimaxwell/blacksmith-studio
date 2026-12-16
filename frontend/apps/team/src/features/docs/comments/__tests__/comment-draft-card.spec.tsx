import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { ProjectDocument } from '@blacksmith/api'
import { useOpenArtifactThread } from '@blacksmith/common/queries/artifact-comments'
import { CommentDraftCard } from '../components/comment-draft-card'
import { useCommentDraft } from '../hooks/use-comment-draft'

vi.mock('@blacksmith/common/queries/artifact-comments', async (actual) => ({
  ...(await actual<object>()),
  useOpenArtifactThread: vi.fn(),
}))

const DOC = { id: 'd-1', project: 'p-1' } as ProjectDocument
const target = { anchor: { block_id: 'b-1' }, quote: 'that nobody owns', top: 0 }

function Draft({
  onAsk,
  onOpened,
  onClose,
}: {
  onAsk: (r: string) => void
  onOpened: (id: string) => void
  onClose: () => void
}) {
  return <CommentDraftCard draft={useCommentDraft(DOC, target, onClose, onAsk, onOpened)} />
}

describe('CommentDraftCard', () => {
  const mutate = vi.fn()
  beforeEach(() => {
    mutate.mockReset()
    vi.mocked(useOpenArtifactThread).mockReturnValue({ mutate } as unknown as ReturnType<typeof useOpenArtifactThread>)
  })

  it('should open a thread on the text, then ask the agent to answer in it', async () => {
    const onAsk = vi.fn()
    const onOpened = vi.fn()
    mutate.mockImplementation((_variables, { onSuccess }) => onSuccess({ id: 't-9' }))
    render(<Draft onAsk={onAsk} onOpened={onOpened} onClose={vi.fn()} />)

    await userEvent.type(screen.getByRole('textbox', { name: 'Comment for the agent' }), 'Make it shorter{Enter}')

    expect(mutate).toHaveBeenCalledWith(
      {
        path: { document_id: 'd-1' },
        body: { anchor: { block_id: 'b-1' }, quote: 'that nobody owns', body: 'Make it shorter', asks_agent: true },
      },
      expect.any(Object),
    )
    expect(onAsk).toHaveBeenCalledWith(expect.stringContaining('This is comment t-9.'))
    expect(onOpened).toHaveBeenCalledWith('t-9')
  })

  it('should put the comment away on Escape without sending it', async () => {
    const onClose = vi.fn()
    render(<Draft onAsk={vi.fn()} onOpened={vi.fn()} onClose={onClose} />)

    await userEvent.type(screen.getByRole('textbox', { name: 'Comment for the agent' }), 'Draft{Escape}')

    expect(mutate).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })
})
