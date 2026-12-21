import { describe, expect, it } from 'vitest'
import { Box } from '@chakra-ui/react'
import { Home } from 'lucide-react'
import { render, screen } from '@blacksmith/test-utils'
import { Breadcrumb } from '../../../atoms/breadcrumb'
import { Text } from '../../../atoms/text'
import { useTextStyle } from '../../../hooks/use-theme-style'
import { NotificationBadge } from '../../../atoms/notification-badge'
import { NavItem } from '../../../molecules/nav-item'
import { colors as classicColors } from '../../colors'
import { semanticTokens as classicTokens } from '../../semantic-tokens'
import { resolveColorToken } from '../../utils/resolve-color-token'
import { colors } from '../colors'
import { semanticTokens } from '../semantic-tokens'
import { Classic, declarations, token } from './test-utils'

function Caption() {
  return (
    <Text as="span" sx={useTextStyle('navSection')}>
      Work
    </Text>
  )
}

const CRUMBS = [{ label: 'Project', to: '/p' }, { label: 'Sprints' }]

describe('forge nav item', () => {
  it('should mark the active row with a 2px green bar', () => {
    render(<NavItem label="Home" href="#" isActive />)
    expect(declarations(screen.getByRole('link'), '::before')).toMatchObject({
      width: '2px',
      background: token('colors', 'brand'),
    })
  })

  it('should raise the active row with ink text', () => {
    render(<NavItem label="Home" href="#" isActive />)
    expect(declarations(screen.getByRole('link'))).toMatchObject({
      background: token('colors', 'surface.raised'),
      color: token('colors', 'ink'),
    })
  })

  it('should keep an inactive row faint until it is hovered', () => {
    render(<NavItem label="Docs" href="#" />)
    const link = screen.getByRole('link')
    expect(declarations(link).color).toBe(token('colors', 'ink.faint'))
    expect(declarations(link, ':hover').color).toBe(token('colors', 'ink'))
  })

  it('should raise the active canvas row as the rail does', () => {
    render(<NavItem label="Docs" href="#" tone="canvas" isActive />)
    expect(declarations(screen.getByRole('link'))).toMatchObject({
      background: token('colors', 'surface.raised'),
      color: token('colors', 'ink'),
    })
  })

  it('should draw an inactive canvas row in ink, washed while it is hovered', () => {
    render(<NavItem label="Docs" href="#" tone="canvas" />)
    const link = screen.getByRole('link')
    expect(declarations(link).color).toBe(token('colors', 'ink'))
    expect(declarations(link, ':hover').background).toBe(token('colors', 'surface.subtle'))
  })

  it('should set the row at 13.5px with 8px 10px padding and 8px corners', () => {
    render(<NavItem label="Docs" href="#" />)
    expect(declarations(screen.getByRole('link'))).toMatchObject({
      'font-size': '13.5px',
      'padding-inline-start': '10px',
      'padding-top': '8px',
      'border-radius': token('radii', 'sm'),
    })
  })

  it('should size the icon at 15px, and 17px in the collapsed rail', () => {
    const { rerender } = render(<NavItem label="Home" icon={<Home />} href="#" />)
    expect(declarations(screen.getByRole('link'), ' .chakra-nav-item__icon svg').width).toBe('15px')
    rerender(<NavItem label={null} icon={<Home />} href="#" aria-label="Home" />)
    expect(declarations(screen.getByRole('link'), ' .chakra-nav-item__icon svg').width).toBe('17px')
  })

  it('should keep the classic 3px accent bar and muted rows', () => {
    render(
      <Classic>
        <NavItem label="Home" href="/a" isActive />
        <NavItem label="Docs" href="/b" />
      </Classic>,
    )
    const [active, idle] = screen.getAllByRole('link')
    expect(declarations(active, '::before')).toMatchObject({
      width: '3px',
      background: token('colors', 'accent'),
    })
    expect(declarations(active).background).toBe(token('colors', 'surface.subtle'))
    expect(declarations(idle)).toMatchObject({
      color: token('colors', 'ink.muted'),
      'font-size': '12px',
    })
  })
})

describe('forge sidebar surface', () => {
  it('should follow the mode: warm grey in light, the site side panel in dark', () => {
    expect(resolveColorToken(semanticTokens.colors, colors, 'surface.sidebar', 'light')).toBe('#f1f0ed')
    expect(resolveColorToken(semanticTokens.colors, colors, 'surface.sidebar', 'dark')).toBe('#111111')
  })

  it('should keep the outer rail dark in both modes', () => {
    expect(resolveColorToken(semanticTokens.colors, colors, 'surface.rail', 'light')).toBe('#111111')
    expect(resolveColorToken(semanticTokens.colors, colors, 'surface.rail', 'dark')).toBe('#111111')
  })

  it.each(['light', 'dark'] as const)('should keep the classic sidebar on the canvas in %s mode', (mode) => {
    expect(resolveColorToken(classicTokens.colors, classicColors, 'surface.sidebar', mode)).toBe(
      resolveColorToken(classicTokens.colors, classicColors, 'surface.canvas', mode),
    )
  })

  it('should caption sections in faint mono capitals', () => {
    render(
      <Box textStyle="navSection" data-testid="caption">
        Work
      </Box>,
    )
    expect(declarations(screen.getByTestId('caption'))).toMatchObject({
      'font-family': token('fonts', 'mono'),
      color: token('colors', 'ink.faint'),
      'text-transform': 'uppercase',
    })
  })

  it('should win over the Text variant when read through useTextStyle', () => {
    render(<Caption />)
    expect(declarations(screen.getByText('Work'))).toMatchObject({
      'font-family': token('fonts', 'mono'),
      color: token('colors', 'ink.faint'),
      'font-size': '10px',
    })
  })

  it('should keep the classic section caption', () => {
    render(
      <Classic>
        <Box textStyle="navSection" data-testid="caption">
          Work
        </Box>
      </Classic>,
    )
    expect(declarations(screen.getByTestId('caption'))).toMatchObject({
      color: token('colors', 'ink.muted'),
      'letter-spacing': '0.14em',
    })
  })
})

describe('forge workspace rail', () => {
  it('should give the rail a line on its right edge', () => {
    render(<Box layerStyle="railFrame" data-testid="rail" />)
    expect(declarations(screen.getByTestId('rail'))['box-shadow']).toBe(
      'inset -1px 0 0 var(--chakra-colors-night-line)',
    )
  })

  it('should draw rail icons faint, lighting to ink on hover', () => {
    render(<Box layerStyle="railButton" data-testid="button" />)
    const button = screen.getByTestId('button')
    expect(declarations(button).color).toBe(token('colors', 'night.inkFaint'))
    expect(declarations(button, ':hover').color).toBe(token('colors', 'night.ink'))
  })

  it('should ring the active workspace in light ink and mark it with a 2px bar', () => {
    render(
      <>
        <Box layerStyle="railTileActive" data-testid="tile" />
        <Box layerStyle="railBar" data-testid="bar" />
      </>,
    )
    expect(declarations(screen.getByTestId('tile'))['box-shadow']).toBe(
      'inset 0 0 0 1.5px var(--chakra-colors-night-ink)',
    )
    expect(declarations(screen.getByTestId('bar'))).toMatchObject({
      width: '2px',
      background: token('colors', 'night.ink'),
    })
  })

  it('should keep the classic white tile and 3px bar', () => {
    render(
      <Classic>
        <Box layerStyle="railTileActive" data-testid="tile" />
        <Box layerStyle="railBar" data-testid="bar" />
      </Classic>,
    )
    expect(declarations(screen.getByTestId('tile')).background).toBe(token('colors', 'white'))
    expect(declarations(screen.getByTestId('bar'))).toMatchObject({
      width: '3px',
      background: token('colors', 'white'),
    })
  })

  it('should frost the sticky bar', () => {
    render(<Box layerStyle="stickyBar" data-testid="bar" />)
    expect(declarations(screen.getByTestId('bar'))['backdrop-filter']).toBe('blur(20px) saturate(1.4)')
  })
})

describe('forge breadcrumb', () => {
  it('should set the trail in faint mono and the current page in ink at 400', () => {
    render(<Breadcrumb items={CRUMBS} />)
    const link = screen.getByRole('link', { name: 'Project' })
    expect(declarations(link)).toMatchObject({
      'font-family': token('fonts', 'mono'),
      'font-size': '11.5px',
      color: token('colors', 'ink.faint'),
    })
    expect(declarations(link, '[aria-current="page"]')).toMatchObject({
      color: token('colors', 'ink'),
      'font-weight': '400',
    })
  })

  it('should keep the classic muted trail', () => {
    render(
      <Classic>
        <Breadcrumb items={CRUMBS} />
      </Classic>,
    )
    expect(declarations(screen.getByRole('link', { name: 'Project' })).color).toBe(token('colors', 'ink.muted'))
  })
})

describe('forge notification badge', () => {
  it('should draw an attention count as a green pill with tabular figures', () => {
    render(<NotificationBadge label="3 unread" count={3} />)
    const css = declarations(screen.getByRole('status'))
    expect(css).toMatchObject({
      background: token('colors', 'brand'),
      color: token('colors', 'brand.contrast'),
      'font-variant-numeric': 'tabular-nums',
    })
    expect(css).not.toHaveProperty('border')
  })

  it('should paint an ambient count the same way', () => {
    render(<NotificationBadge label="3 items" count={3} tone="neutral" />)
    expect(declarations(screen.getByRole('status'))).toMatchObject({
      background: token('colors', 'brand'),
      color: token('colors', 'brand.contrast'),
    })
  })

  it('should keep the dot a plain accent dot', () => {
    render(<NotificationBadge label="Unread" />)
    expect(declarations(screen.getByRole('status'))).toMatchObject({
      width: '6px',
      background: token('colors', 'accent'),
    })
  })

  it('should keep the classic solid count', () => {
    render(
      <Classic>
        <NotificationBadge label="3 unread" count={3} />
      </Classic>,
    )
    expect(declarations(screen.getByRole('status'))).toMatchObject({
      background: token('colors', 'accent'),
      'font-weight': token('fontWeights', 'bold'),
    })
  })
})
