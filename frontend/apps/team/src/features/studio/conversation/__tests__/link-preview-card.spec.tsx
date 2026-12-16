import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { LinkPreviewCard } from '../components/link-preview-card'
import { useLinkSearch } from '@/api/hooks/search'

vi.mock('@/api/hooks/search', () => ({ useLinkSearch: vi.fn() }))

const url = 'https://www.theblacksmith.studio/blog/agent-substrate-in-blacksmith-studio'

describe('LinkPreviewCard', () => {
  it('should show the page a message links to, opening it in a new tab', () => {
    vi.mocked(useLinkSearch).mockReturnValue({
      data: {
        preview: {
          url,
          title: 'How Blacksmith Studio keeps an agent’s work',
          description: 'Boxes that sleep.',
          image: '',
          site_name: 'Blacksmith Studio',
        },
      },
    } as never)
    render(<LinkPreviewCard text={`what's this one about ${url}`} />)

    expect(useLinkSearch).toHaveBeenCalledWith(url)
    expect(screen.getByRole('link', { name: /How Blacksmith Studio keeps an agent’s work/ })).toHaveAttribute(
      'href',
      url,
    )
    expect(screen.getByText('Boxes that sleep.')).toBeInTheDocument()
  })

  it('should show nothing for a page with no preview', () => {
    vi.mocked(useLinkSearch).mockReturnValue({ data: { preview: null } } as never)
    render(<LinkPreviewCard text={url} />)

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('should not ask for a preview of a message without a link', () => {
    vi.mocked(useLinkSearch).mockReturnValue({ data: undefined } as never)
    render(<LinkPreviewCard text="make a PR" />)

    expect(useLinkSearch).toHaveBeenLastCalledWith(null)
  })
})
