import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { StudioOfferCard } from '../components/studio-offer-card'

describe('StudioOfferCard', () => {
  it('should show the brief and go to the studio on a click', async () => {
    const onGo = vi.fn()
    render(<StudioOfferCard brief="Make the refund button call the API." onGo={onGo} isGoing={false} />)

    expect(screen.getByText('Make the refund button call the API.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Go to studio' }))

    expect(onGo).toHaveBeenCalled()
  })
})
