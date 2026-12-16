import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Button } from '../../../atoms/button'
import { IconButton } from '../../../atoms/icon-button'
import { Classic, declarations, FOCUS_OUTLINE, token } from './test-utils'

const VARIANTS = ['primary', 'secondary', 'soft', 'subtle', 'ghost', 'danger'] as const
const button = (name: string, state = '') => declarations(screen.getByRole('button', { name }), state)

describe('forge Button', () => {
  it('should be fully round at weight 500 in every variant', () => {
    render(
      <>
        {VARIANTS.map((v) => (
          <Button key={v} variant={v}>
            {v}
          </Button>
        ))}
      </>,
    )
    for (const v of VARIANTS) {
      expect(button(v)['border-radius']).toBe(token('radii', 'pill'))
      expect(button(v)['font-weight']).toBe('500')
    }
  })

  it.each([
    ['lg', '48px', '15px', '24px'],
    ['md', '40px', '14px', '16px'],
    ['sm', '32px', '13px', '12px'],
    ['xs', '28px', '12px', '10px'],
  ] as const)('should be %s: %s tall, %s type, %s sides', (size, height, fontSize, side) => {
    render(<Button size={size}>Go</Button>)
    expect(button('Go')).toMatchObject({
      height,
      'font-size': fontSize,
      'padding-inline-start': side,
    })
  })

  it('should paint primary as the site solid: action fill, action.contrast text, .86 on hover', () => {
    render(<Button>Save</Button>)
    expect(button('Save')).toMatchObject({
      background: token('colors', 'action'),
      color: token('colors', 'action.contrast'),
    })
    expect(button('Save', ':hover').opacity).toBe('0.86')
  })

  it('should shrink to .98 while pressed', () => {
    render(<Button>Save</Button>)
    expect(button('Save', ':active').transform).toBe('scale(0.98)')
  })

  it('should paint secondary as the site ghost: a border line that turns ink.faint on hover', () => {
    render(<Button variant="secondary">Cancel</Button>)
    expect(button('Cancel')).toMatchObject({
      background: token('colors', 'transparent'),
      'border-color': token('colors', 'border'),
    })
    expect(button('Cancel', ':hover')['border-color']).toBe(token('colors', 'ink.faint'))
  })

  it('should paint subtle as the site quiet: muted ink that turns ink on hover', () => {
    render(<Button variant="subtle">Skip</Button>)
    expect(button('Skip').color).toBe(token('colors', 'ink.muted'))
    expect(button('Skip', ':hover').color).toBe(token('colors', 'ink'))
  })

  it('should keep danger on the danger colour', () => {
    render(<Button variant="danger">Delete</Button>)
    expect(button('Delete').background).toBe(token('colors', 'danger'))
  })

  it('should run state changes on the fast duration and standard easing', () => {
    render(<Button>Go</Button>)
    expect(button('Go')).toMatchObject({
      'transition-duration': 'var(--chakra-transition-duration-fast)',
      'transition-timing-function': 'var(--chakra-transition-easing-standard)',
    })
  })

  it('should draw the focus outline on keyboard focus', () => {
    render(<Button>Go</Button>)
    expect(button('Go', ':focus-visible')).toMatchObject(FOCUS_OUTLINE)
  })

  it('should make an icon button round, and square at the text button height', () => {
    render(<IconButton aria-label="Add" icon={<span>+</span>} size="sm" />)
    expect(button('Add')['border-radius']).toBe(token('radii', 'pill'))
    expect(getComputedStyle(screen.getByRole('button', { name: 'Add' })).width).toBe('32px')
  })

  it('should leave classic buttons as they were', () => {
    render(
      <Classic>
        <Button size="sm">Old</Button>
        <IconButton aria-label="Old icon" icon={<span>+</span>} size="sm" />
      </Classic>,
    )
    expect(button('Old')).toMatchObject({ 'border-radius': token('radii', 'sm'), height: '36px' })
    expect(getComputedStyle(screen.getByRole('button', { name: 'Old icon' })).width).toBe('36px')
  })
})
