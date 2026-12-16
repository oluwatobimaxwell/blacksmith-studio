import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Card } from '../../../atoms/card'
import { Skeleton } from '../../../atoms/skeleton'
import { Surface } from '../../../atoms/surface'
import { AvatarStack } from '../../../molecules/avatar-stack'
import { Callout } from '../../../molecules/callout'
import { EmptyState } from '../../../molecules/empty-state'
import { Classic, declarations, token } from './test-utils'

describe('forge cards and surfaces', () => {
  it('should give a card 16px corners and the card shadow in place of a border', () => {
    render(<Card data-testid="card">Body</Card>)
    expect(declarations(screen.getByTestId('card'))).toMatchObject({
      'border-radius': token('radii', 'xl'),
      'box-shadow': token('shadows', 'card'),
      border: 'var(--chakra-borders-none)',
    })
  })

  it.each(['outline', 'elevated', 'flat'] as const)('should keep a %s card free of heavy shadows', (variant) => {
    render(
      <Card data-testid="card" variant={variant}>
        Body
      </Card>,
    )
    expect(declarations(screen.getByTestId('card'))['box-shadow']).toBe(token('shadows', 'card'))
  })

  it('should give a surface 16px corners and the card shadow, with a transparent border', () => {
    render(<Surface data-testid="surface">Body</Surface>)
    expect(declarations(screen.getByTestId('surface'))).toMatchObject({
      'border-radius': token('radii', 'xl'),
      'box-shadow': token('shadows', 'card'),
      'border-color': token('colors', 'transparent'),
    })
  })

  it('should still let a caller draw a surface border', () => {
    render(
      <Surface data-testid="surface" borderColor="danger.line">
        Body
      </Surface>,
    )
    expect(declarations(screen.getByTestId('surface'))['border-color']).toBe(token('colors', 'danger.line'))
  })

  it('should keep the classic surface border and drop shadow', () => {
    render(
      <Classic>
        <Surface data-testid="surface">Body</Surface>
      </Classic>,
    )
    expect(declarations(screen.getByTestId('surface'))).toMatchObject({
      'border-radius': token('radii', 'md'),
      'box-shadow': token('shadows', 'sm'),
    })
  })

  it('should give a callout the card corner and a hairline', () => {
    render(<Callout data-testid="callout">Quote</Callout>)
    expect(declarations(screen.getByTestId('callout'))).toMatchObject({
      'border-radius': token('radii', 'xl'),
      'box-shadow': token('shadows', 'hairline'),
    })
  })

  it('should leave an empty state quiet, with no card chrome', () => {
    render(<EmptyState data-testid="empty" title="Nothing yet" />)
    const css = declarations(screen.getByTestId('empty'))
    expect(css['box-shadow']).toBeUndefined()
    expect(css.background).toBeUndefined()
    expect(css.border).toBeUndefined()
  })

  it('should ring stacked avatars in the page background', () => {
    render(
      <AvatarStack
        items={[
          { key: 'a', name: 'Ada Lovelace' },
          { key: 'b', name: 'Bo Diddley' },
        ]}
      />,
    )
    const avatar = document.querySelector('.chakra-avatar')
    expect(declarations(avatar)['border-color']).toBe(token('colors', 'surface.canvas'))
  })

  it('should run the skeleton on the warm skeleton tokens', () => {
    render(<Skeleton data-testid="skeleton" h="10px" />)
    const css = declarations(screen.getByTestId('skeleton'))
    expect(JSON.stringify(css)).toContain('var(--chakra-colors-skeleton-start)')
  })
})
