import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { StudioNavFrame } from '../components/layout/studio-nav-frame'

describe('StudioNavFrame', () => {
  it('should keep the chats beside the chat shown', () => {
    render(
      <StudioNavFrame nav={<p>Chats list</p>} isNavOpen isPhone={false} isSwitching={false}>
        <p>The chat</p>
      </StudioNavFrame>,
    )

    expect(screen.getByRole('complementary', { name: 'Chats' })).toHaveTextContent('Chats list')
    expect(screen.getByText('The chat')).toBeVisible()
  })

  it('should let the chats cover the chat on a phone while they are open', () => {
    render(
      <StudioNavFrame nav={<p>Chats list</p>} isNavOpen isPhone isSwitching={false}>
        <p>The chat</p>
      </StudioNavFrame>,
    )

    expect(screen.getByText('The chat')).not.toBeVisible()
  })

  it('should dim the chat and hold it still while another is drawn in its place', () => {
    render(
      <StudioNavFrame nav={<p>Chats list</p>} isNavOpen isPhone={false} isSwitching>
        <p>The chat</p>
      </StudioNavFrame>,
    )

    expect(screen.getByText('The chat').parentElement).toHaveAttribute('aria-busy', 'true')
  })
})
