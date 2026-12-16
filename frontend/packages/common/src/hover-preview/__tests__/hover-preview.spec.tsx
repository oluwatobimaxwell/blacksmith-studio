import { describe, expect, it } from 'vitest'
import { act, screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { HoverPreview } from '../hover-preview'

describe('HoverPreview', () => {
  it('should wait as long as it is told before showing the card, so a pointer passing by opens nothing', async () => {
    const { user } = render(
      <HoverPreview openDelay={1000} header="The card" body="What it says">
        <button type="button">The row</button>
      </HoverPreview>,
    )

    await user.hover(screen.getByRole('button', { name: 'The row' }))
    await act(() => new Promise((resolve) => setTimeout(resolve, 400)))

    expect(screen.queryByText('What it says')).not.toBeInTheDocument()
    expect(await screen.findByText('What it says', {}, { timeout: 2000 })).toBeInTheDocument()
  })
})
