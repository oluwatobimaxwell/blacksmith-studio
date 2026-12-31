import { useEffect } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { studioActions } from '@/stores'
import { studioStorage } from '@/stores/studio/studio-store'
import { StudioTabBody } from '../components/pane/studio-tab-body'
import { useIsTabShown } from '../hooks/use-is-tab-shown'
import type { StudioTabsState } from '../hooks/use-studio-tabs'
import type { StudioPage } from '../utils/studio-pages'
import type { StudioSubject } from '../utils/studio-subject'

// Each page draws its name and whether its tab is the one shown, and counts the times it was put on the page.
const mounted = vi.hoisted(() => new Map<string, number>())
vi.mock('../components/studio-main', () => ({ StudioMain: ({ page }: { page: string }) => <Page page={page} /> }))
vi.mock('../components/pane/studio-launcher', () => ({ StudioLauncher: () => <p>What can be opened</p> }))

function Page({ page }: { page: string }) {
  const isShown = useIsTabShown()
  useEffect(() => {
    mounted.set(page, (mounted.get(page) ?? 0) + 1)
  }, [page])
  return <p>{`${page} ${isShown ? 'shown' : 'hidden'}`}</p>
}

const CHAT = 'chat-1'
const subject: StudioSubject = { kind: 'chat', projectId: 'p1', chatId: CHAT }
const tabs = { launcher: { studio: [], apps: [] }, addMenu: { pages: [], apps: [] } } as unknown as StudioTabsState

function body(page: StudioPage | null, step: string | null = null) {
  return (
    <StudioTabBody
      tabs={tabs}
      page={page}
      step={step && <p>{step}</p>}
      subject={subject}
      work={null}
      onPickTicket={null}
      logHandoff={null}
    />
  )
}

afterEach(() => {
  mounted.clear()
  studioStorage.flush()
})

describe('StudioTabBody', () => {
  it('should show what can be opened with no tab open', () => {
    render(body(null))

    expect(screen.getByText('What can be opened')).toBeInTheDocument()
  })

  it('should keep the Code tab drawn, hidden, while another tab is shown, and draw it once', async () => {
    act(() => studioActions.update(CHAT, { tabs: ['code', 'tickets'] }))
    const { rerender } = render(body('code'))
    expect(await screen.findByText('code shown')).toBeInTheDocument()

    rerender(body('tickets'))
    expect(await screen.findByText('tickets shown')).toBeInTheDocument()
    expect(screen.getByText('code hidden')).not.toBeVisible()

    rerender(body('code'))
    expect(await screen.findByText('code shown')).toBeVisible()
    expect(mounted.get('code')).toBe(1)
  })

  it('should let a tab that keeps nothing go once another is shown', async () => {
    act(() => studioActions.update(CHAT, { tabs: ['tickets', 'artifacts'] }))
    const { rerender } = render(body('tickets'))
    expect(await screen.findByText('tickets shown')).toBeInTheDocument()

    rerender(body('artifacts'))

    expect(await screen.findByText('artifacts shown')).toBeInTheDocument()
    expect(screen.queryByText(/^tickets/)).not.toBeInTheDocument()
  })

  it('should show a step picked in the chat over the tab, keeping the Code tab hidden beneath', async () => {
    act(() => studioActions.update(CHAT, { tabs: ['code'] }))
    const { rerender } = render(body('code'))
    expect(await screen.findByText('code shown')).toBeInTheDocument()

    rerender(body('code', 'The step'))

    expect(screen.getByText('The step')).toBeInTheDocument()
    expect(await screen.findByText('code hidden')).not.toBeVisible()
  })
})
