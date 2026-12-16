import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { ChatSurface } from '../components/chat-surface'

const props = {
  items: [],
  cast: {} as never,
  currentUserId: null,
  prUrl: null,
  waiting: null,
  selectedId: null,
  onSelect: vi.fn(),
  outbox: { retry: vi.fn() },
  onResend: null,
  composer: null,
  empty: <p>Say hello</p>,
}

describe('ChatSurface', () => {
  it('should show the thread loading, not the welcome, while its messages are on their way', () => {
    render(<ChatSurface {...props} isLoading />)

    expect(screen.getByLabelText('Loading conversation')).toBeInTheDocument()
    expect(screen.queryByText('Say hello')).not.toBeInTheDocument()
  })

  it('should show the welcome once a chat with nothing said has loaded', () => {
    render(<ChatSurface {...props} />)

    expect(screen.getByText('Say hello')).toBeInTheDocument()
  })
})
