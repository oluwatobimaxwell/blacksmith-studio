import { describe, expect, it, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { DESKTOP_WIDTH, MOBILE_WIDTH, renderRoute, setViewportWidth } from '@blacksmith/test-utils'
import { StudioInnerSidebar, StudioLayout, StudioRailBar, type RailEntry } from '..'

// jsdom applies no stylesheet breakpoints, so the inner sidebar's panel is queried hidden.
afterEach(() => window.localStorage.clear())

const sidebarOf = (title: string) => () => (
  <StudioInnerSidebar title={title}>
    <span>{title} list</span>
  </StudioInnerSidebar>
)
const entries: RailEntry[] = [
  { key: 'home', label: 'Home', icon: null, href: '/home', isActive: true, sidebar: sidebarOf('Home') },
  { key: 'docs', label: 'Docs', icon: null, href: '/docs', isActive: false, sidebar: sidebarOf('Docs') },
]

function Frame() {
  return (
    <StudioLayout
      header={null}
      rail={<StudioRailBar label="Pages" entries={entries} />}
      railEntries={entries}
      main={<span>Page</span>}
    />
  )
}

describe('StudioLayout sidebars', () => {
  it('should leave a hidden page off the rail, yet draw its sidebar while it is open', () => {
    setViewportWidth(DESKTOP_WIDTH)
    const withHidden: RailEntry[] = [
      { ...entries[0]!, isActive: false },
      {
        key: 'settings',
        label: 'Settings',
        icon: null,
        href: '/settings',
        isActive: true,
        isHidden: true,
        sidebar: sidebarOf('Settings'),
      },
    ]
    renderRoute(
      [
        {
          path: '/settings',
          element: (
            <StudioLayout
              header={null}
              rail={<StudioRailBar label="Pages" entries={withHidden} />}
              railEntries={withHidden}
              main={<span>Page</span>}
            />
          ),
        },
      ],
      { initialEntries: ['/settings'] },
    )

    expect(screen.queryByRole('link', { name: 'Settings' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Settings', hidden: true })).toBeInTheDocument()
  })

  it("should draw the open page's sidebar beside it", () => {
    setViewportWidth(DESKTOP_WIDTH)
    renderRoute([{ path: '/home', element: <Frame /> }], { initialEntries: ['/home'] })

    expect(screen.getByRole('navigation', { name: 'Home', hidden: true })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Docs', hidden: true })).not.toBeInTheDocument()
  })

  it("should show another page's sidebar from its rail entry while folded, and keep it open once that page is opened", async () => {
    setViewportWidth(DESKTOP_WIDTH)
    window.localStorage.setItem('studio:inner-sidebar-collapsed', 'true')
    const { user } = renderRoute(
      [
        { path: '/home', element: <Frame /> },
        { path: '/docs', element: <Frame /> },
      ],
      { initialEntries: ['/home'] },
    )

    await user.hover(screen.getByRole('link', { name: 'Docs' }))
    expect(await screen.findByRole('navigation', { name: 'Docs', hidden: true })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Keep the sidebar open', hidden: true })).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Docs' }))
    await waitFor(() => expect(window.localStorage.getItem('studio:inner-sidebar-collapsed')).toBe('false'))
  })

  it('should keep the sidebar in a sheet on a phone, opened from the bar and closed from its head', async () => {
    setViewportWidth(MOBILE_WIDTH)
    const { user } = renderRoute([{ path: '/home', element: <Frame /> }], { initialEntries: ['/home'] })
    expect(screen.queryByRole('navigation', { name: 'Home', hidden: true })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open the sidebar' }))
    expect(await screen.findByRole('navigation', { name: 'Home' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close the sidebar' }))
    await waitFor(() => expect(screen.queryByRole('navigation', { name: 'Home' })).not.toBeInTheDocument())
  })
})
