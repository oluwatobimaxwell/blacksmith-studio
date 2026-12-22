import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@blacksmith/test-utils'
import { WaitingOnYou } from '../components/overview/waiting-on-you'
import type { NeedItem } from '../utils'

const need = (n: number): NeedItem => ({
  key: `k${n}`,
  kind: 'task',
  code: `T-${n}`,
  title: `Task ${n}`,
  why: 'Yours',
  action: 'Open',
  href: `/t/${n}`,
})

describe('WaitingOnYou', () => {
  it('should list the first five, each opening where to act, and the whole queue in a drawer from See all', async () => {
    const { user } = render(<WaitingOnYou needs={[1, 2, 3, 4, 5, 6, 7].map(need)} />)

    expect(screen.getAllByRole('link', { name: /Task \d/ })).toHaveLength(5)
    expect(screen.queryByText('Task 6')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /See all 7/ }))

    const drawer = await screen.findByRole('dialog')
    expect(within(drawer).getByText('Task 7')).toBeInTheDocument()
  })

  it('should say so when nothing waits', () => {
    render(<WaitingOnYou needs={[]} />)

    expect(screen.getByText('You are all caught up. Nothing here waits on you.')).toBeInTheDocument()
  })

  it('should offer no See all when the queue fits', () => {
    render(<WaitingOnYou needs={[1, 2, 3].map(need)} />)

    expect(screen.queryByRole('button', { name: /See all/ })).not.toBeInTheDocument()
  })
})
