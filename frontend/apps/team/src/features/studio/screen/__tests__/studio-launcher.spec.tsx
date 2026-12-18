import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { StudioLauncher } from '../components/pane/studio-launcher'
import { isOffered, studioPagesFor } from '../utils/studio-pages'

const pages = (kind: 'task' | 'session' | 'chat') =>
  studioPagesFor(kind)
    .filter(isOffered)
    .map((page) => ({
      ...page,
      onOpen: vi.fn(),
      badge: page.value === 'changes' ? { count: 80 } : undefined,
    }))

const items = (kind: 'task' | 'session' | 'chat', apps: ReturnType<typeof pages> = []) => ({
  studio: pages(kind),
  apps,
})

const menu = { target: { kind: 'task' as const, taskId: 't1' }, pages: [], apps: [] }

describe('StudioLauncher', () => {
  it('should group what opens beside the chat by the part of the work it is for, in order', () => {
    render(<StudioLauncher items={items('session')} menu={menu} />)

    const nav = within(screen.getByRole('navigation', { name: 'Open beside the chat' }))
    const sections = nav.getAllByRole('region').map((section) => section.getAttribute('aria-label'))
    expect(sections).toEqual(['Work', 'Check', 'Ship'])
    const work = within(screen.getByRole('region', { name: 'Work' }))
    expect(work.getAllByRole('button').map((row) => row.textContent)).toEqual(
      ['Tickets', 'Artifacts', 'Code', 'Changes80Ctrl+D'].map((text) => expect.stringContaining(text.slice(0, 4))),
    )
    expect(work.getByText('80')).toBeInTheDocument()
  })

  it("should list the workspace's apps apart, after what Studio comes with", () => {
    const tickets = pages('session')[0]!
    const hello = {
      ...tickets,
      value: 'blacksmith.hello' as typeof tickets.value,
      label: 'Hello',
      group: 'Apps' as const,
    }
    render(<StudioLauncher items={items('session', [hello])} menu={menu} />)

    const nav = within(screen.getByRole('navigation', { name: 'Open beside the chat' }))
    expect(nav.getAllByRole('region').map((section) => section.getAttribute('aria-label'))).toEqual([
      'Work',
      'Check',
      'Ship',
      'Apps',
    ])
    expect(
      within(screen.getByRole('region', { name: 'Apps' })).getByRole('button', { name: /Hello/ }),
    ).toBeInTheDocument()
  })

  it('should show the shortcut that opens each, as this system names its keys', () => {
    render(<StudioLauncher items={items('session')} menu={menu} />)

    expect(within(screen.getByRole('button', { name: /Changes/ })).getByText('Ctrl+D')).toBeInTheDocument()
  })

  it('should keep each line to its name, saying what it is for on hover', async () => {
    render(<StudioLauncher items={items('session')} menu={menu} />)

    expect(screen.queryByText('Cases to check before it ships')).not.toBeInTheDocument()
    await userEvent.hover(screen.getByRole('button', { name: /Test cases/ }))

    expect(await screen.findByText('Cases to check before it ships')).toBeInTheDocument()
  })

  it("should leave Tickets out of a ticket's studio", () => {
    render(<StudioLauncher items={items('task')} menu={menu} />)

    expect(screen.queryByRole('button', { name: /Tickets/ })).not.toBeInTheDocument()
  })
})
