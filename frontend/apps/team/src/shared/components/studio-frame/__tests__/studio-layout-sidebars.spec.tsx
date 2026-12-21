import { describe, expect, it, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { DESKTOP_WIDTH, MOBILE_WIDTH, renderRoute, setViewportWidth } from '@blacksmith/test-utils'
import { StudioInnerSidebar, StudioLayout, type RailEntry } from '..'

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
  return <StudioLayout header={null} railEntries={entries} main={<span>Page</span>} />
}

describe('StudioLayout sidebars', () => {
  it("should draw a hidden page's sidebar while it is open", () => {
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
          element: <StudioLayout header={null} railEntries={withHidden} main={<span>Page</span>} />,
        },
      ],
      { initialEntries: ['/settings'] },
    )

    expect(screen.getByRole('navigation', { name: 'Settings', hidden: true })).toBeInTheDocument()
  })

  it("should draw the open page's sidebar beside it", () => {
    setViewportWidth(DESKTOP_WIDTH)
    renderRoute([{ path: '/home', element: <Frame /> }], { initialEntries: ['/home'] })

    expect(screen.getByRole('navigation', { name: 'Home', hidden: true })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Docs', hidden: true })).not.toBeInTheDocument()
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
