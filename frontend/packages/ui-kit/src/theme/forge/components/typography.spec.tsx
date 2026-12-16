import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Heading } from '../../../atoms/heading'
import { Text } from '../../../atoms/text'
import { PageHeader } from '../../../organisms/page-header'
import { Heading as forgeHeading } from './heading'
import { Classic, declarations, token } from './test-utils'

const SIZES = ['sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'] as const

describe('forge typography', () => {
  it.each(SIZES)('should set a %s heading at weight 500 with tight tracking', (size) => {
    render(<Heading size={size}>Title</Heading>)
    const css = declarations(screen.getByRole('heading'))
    expect(css['font-weight']).toBe('500')
    expect(css['letter-spacing']).toMatch(/^-0\.0\d+em$/)
  })

  it('should balance heading lines', () => {
    expect(forgeHeading.baseStyle).toMatchObject({ textWrap: 'balance' })
  })

  it('should size page titles at 28px', () => {
    render(<PageHeader title="Sprint board" />)
    expect(declarations(screen.getByRole('heading', { name: 'Sprint board' }))['font-size']).toBe('28px')
  })

  it('should set lede text at 18px in muted ink', () => {
    render(<Text variant="lede">Lead</Text>)
    expect(declarations(screen.getByText('Lead'))).toMatchObject({
      'font-size': '18px',
      color: token('colors', 'ink.muted'),
    })
  })

  it('should set eyebrows in uppercase mono, faint and widely tracked', () => {
    render(<Text variant="eyebrow">Step one</Text>)
    expect(declarations(screen.getByText('Step one'))).toMatchObject({
      'font-family': token('fonts', 'mono'),
      'text-transform': 'uppercase',
      'letter-spacing': token('letterSpacings', 'widest'),
      color: token('colors', 'ink.faint'),
    })
  })

  it('should leave dense body text at 14px', () => {
    render(<Text>Row</Text>)
    expect(declarations(screen.getByText('Row'))['font-size']).toBe('14px')
  })

  it('should keep classic headings at weight 600 and page titles at 24px', () => {
    render(
      <Classic>
        <PageHeader title="Old" />
      </Classic>,
    )
    expect(declarations(screen.getByRole('heading', { name: 'Old' }))).toMatchObject({
      'font-weight': '600',
      'font-size': '24px',
    })
  })
})
