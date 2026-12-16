import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Badge } from '../../../atoms/badge'
import { Pill } from '../../../atoms/pill'
import { Classic, declarations, FOCUS_OUTLINE, token } from './test-utils'

const PILL_LOOK = {
  'font-family': token('fonts', 'mono'),
  'font-size': '10px',
  'text-transform': 'uppercase',
  'letter-spacing': '0.08em',
  'padding-top': '3px',
  'padding-inline-start': '8px',
  'border-radius': token('radii', 'pill'),
  border: '1px solid',
}

describe('forge Badge', () => {
  it('should take the site pill look', () => {
    render(<Badge intent="success">Live</Badge>)
    expect(declarations(screen.getByText('Live'))).toMatchObject(PILL_LOOK)
  })

  it.each(['success', 'warning', 'danger'] as const)(
    'should draw %s as a line over a soft fill in its own colour',
    (intent) => {
      render(<Badge intent={intent}>State</Badge>)
      expect(declarations(screen.getByText('State'))).toMatchObject({
        background: token('colors', `${intent}.soft`),
        'border-color': token('colors', `${intent}.line`),
        color: token('colors', intent),
      })
    },
  )

  it('should draw neutral in muted ink on the subtle surface', () => {
    render(<Badge>Draft</Badge>)
    expect(declarations(screen.getByText('Draft'))).toMatchObject({
      background: token('colors', 'surface.subtle'),
      'border-color': token('colors', 'border'),
      color: token('colors', 'ink.muted'),
    })
  })

  it('should keep the classic weight under classic', () => {
    render(
      <Classic>
        <Badge>Old</Badge>
      </Classic>,
    )
    expect(declarations(screen.getByText('Old'))['font-weight']).toBe('600')
  })
})

describe('forge Pill', () => {
  it('should give tonal pills the site pill look', () => {
    render(<Pill intent="warning">Late</Pill>)
    expect(declarations(screen.getByText('Late'))).toMatchObject({
      ...PILL_LOOK,
      color: token('colors', 'warning'),
    })
  })

  it('should fill an active toggle pill with brand', () => {
    render(
      <Pill isActive onClick={() => {}}>
        All
      </Pill>,
    )
    expect(declarations(screen.getByRole('button', { name: 'All' }))).toMatchObject({
      background: token('colors', 'brand'),
      color: token('colors', 'brand.contrast'),
    })
  })

  it('should draw the focus outline on a toggle pill', () => {
    render(<Pill onClick={() => {}}>All</Pill>)
    expect(declarations(screen.getByRole('button', { name: 'All' }), ':focus-visible')).toMatchObject(FOCUS_OUTLINE)
  })
})
