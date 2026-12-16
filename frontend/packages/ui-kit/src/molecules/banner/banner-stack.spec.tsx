import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { Banner } from './banner'
import { BannerStack } from './banner-stack'

function Dismissible() {
  const [isShown, setShown] = useState(true)
  return isShown ? (
    <Banner surface="strip" variant="accent" title="Join the challenge" onDismiss={() => setShown(false)} />
  ) : null
}

describe('BannerStack', () => {
  it('should show a lone banner as itself', () => {
    render(
      <BannerStack>
        <Banner surface="strip" title="Reconnect GitHub" />
      </BannerStack>,
    )

    expect(screen.getByText('Reconnect GitHub')).toBeInTheDocument()
    expect(screen.queryByText(/notices for you/)).not.toBeInTheDocument()
  })

  it('should show nothing when no banner inside has anything to say', () => {
    const { container } = render(<BannerStack>{null}</BannerStack>)

    expect(container.querySelector('[data-banner]')).toBeNull()
  })

  it('should fold several into one summary naming each, the most pressing first', () => {
    render(
      <BannerStack>
        <Banner surface="strip" variant="accent" title="Join the challenge" />
        <Banner surface="strip" variant="danger" title="Reconnect GitHub" />
      </BannerStack>,
    )

    expect(screen.getByText('2 notices for you')).toBeInTheDocument()
    expect(screen.getByText('Reconnect GitHub · Join the challenge')).toBeInTheDocument()
    expect(screen.getAllByText(/Join the challenge/)).toHaveLength(1)
  })

  it('should list each in a drawer with its own action, closing once one is taken', async () => {
    const act = vi.fn()
    render(
      <BannerStack>
        <Banner
          surface="strip"
          title="Reconnect GitHub"
          action={
            <button type="button" onClick={act}>
              Reconnect
            </button>
          }
        />
        <Banner surface="strip" title="Set up your sprint" />
      </BannerStack>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'See all 2' }))
    const drawer = await screen.findByRole('dialog')
    expect(within(drawer).getByText('Set up your sprint')).toBeInTheDocument()
    await userEvent.click(within(drawer).getByRole('button', { name: 'Reconnect' }))

    expect(act).toHaveBeenCalledOnce()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('should go back to a lone banner once the other is dismissed from the drawer', async () => {
    render(
      <BannerStack>
        <Banner surface="strip" title="Reconnect GitHub" />
        <Dismissible />
      </BannerStack>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'See all 2' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Dismiss' }))

    await waitFor(() => expect(screen.queryByText(/notices for you/)).not.toBeInTheDocument())
    expect(screen.getAllByText('Reconnect GitHub').length).toBeGreaterThan(0)
  })
})
