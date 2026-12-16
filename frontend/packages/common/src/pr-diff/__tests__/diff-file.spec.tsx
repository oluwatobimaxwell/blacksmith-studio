import { beforeAll, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { ThemeProvider } from '@chakra-ui/react'
import { classicTheme } from '@blacksmith/ui-kit/theme'
import { declarations, render } from '@blacksmith/test-utils'
import type { ReviewFinding, TaskPrFile } from '@blacksmith/api'
import { DiffFile } from '../diff-file'

const FILE: TaskPrFile = {
  path: 'src/api/reviews.ts',
  status: 'modified',
  additions: 1,
  deletions: 1,
  patch: '@@ -1,2 +1,2 @@\n const a = 1\n-const limit = 10\n+const limit = 20\n',
}

const NOTE: ReviewFinding = {
  file: 'src/api/reviews.ts',
  line: 0,
  severity: 'major',
  summary: 'Read `limit` from settings',
}

/** The element carrying the diff body's styles: the one whose rules
 *  reach into the library's markup. */
function diffBody(container: HTMLElement): Element | null {
  return container.querySelector('.diff-tailwindcss-wrapper')?.parentElement ?? null
}

/** The forge tints sit on a tripled class, so they outrank the classic
 *  overrides and the library's own themes. */
function tintRule(body: Element | null, mode: 'dark' | 'light'): string {
  const cls = [...(body?.classList ?? [])].find((c) => c.startsWith('css-'))
  return `.${cls}.${cls} .diff-tailwindcss-wrapper[data-theme="${mode}"] .diff-style-root`
}

describe('forge diff', () => {
  // The library measures line widths on a canvas, which jsdom lacks.
  beforeAll(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      font: '',
      measureText: () => ({ width: 7 }),
    } as unknown as CanvasRenderingContext2D)
  })

  it('should tint deleted and added lines red and green at .10 in dark mode', () => {
    const { container } = render(<DiffFile file={FILE} />)
    const body = diffBody(container)
    const tints = declarations(body, tintRule(body, 'dark'))
    expect(tints['--diff-del-content--']).toBe('rgba(240, 90, 70, 0.10)')
    expect(tints['--diff-add-content--']).toBe('rgba(76, 195, 138, 0.10)')
    expect(tints['--diff-plain-lineNumber-color--']).toBe('#555555')
  })

  it('should keep the same hues, faintly, in light mode', () => {
    const { container } = render(<DiffFile file={FILE} />)
    const body = diffBody(container)
    const tints = declarations(body, tintRule(body, 'light'))
    expect(tints['--diff-del-content--']).toMatch(/^rgba\(240, 90, 70, 0\.\d+\)$/)
    expect(tints['--diff-add-content--']).toMatch(/^rgba\(76, 195, 138, 0\.\d+\)$/)
  })

  it('should strike through the text of a deleted line', () => {
    const { container } = render(<DiffFile file={FILE} />)
    const body = diffBody(container)
    expect(declarations(body, ' [data-operator="-"]~*')).toMatchObject({ 'text-decoration': 'line-through' })
    expect(declarations(body, ' .diff-style-root td')).toMatchObject({ 'line-height': '1.85' })
  })

  it('should draw backticked names in a review note as code chips', () => {
    render(<DiffFile file={FILE} notes={[NOTE]} />)
    const chip = screen.getByText('limit')
    expect(declarations(chip)).toMatchObject({
      'font-family': 'var(--chakra-fonts-mono)',
      background: 'var(--chakra-colors-surface-raised)',
    })
  })

  it('should leave the classic diff on its own tints and keep the backticks', () => {
    const { container } = render(
      <ThemeProvider theme={classicTheme}>
        <DiffFile file={FILE} notes={[NOTE]} />
      </ThemeProvider>,
    )
    const body = diffBody(container)
    expect(declarations(body, tintRule(body, 'dark'))).toEqual({})
    expect(declarations(screen.getByText('limit'), '::before')).toMatchObject({ content: '"`"' })
  })

  it('should open a comment under a line picked with its plus', async () => {
    // The library draws a widget only once it has measured room for it, which jsdom never has.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600 } as DOMRect)
    const { container } = render(
      <DiffFile
        file={FILE}
        renderLineComment={(pick) => <div>{`comment on ${pick.side} ${pick.start}: ${pick.code}`}</div>}
      />,
    )
    const plus = container.querySelectorAll<HTMLButtonElement>('[data-add-widget="new"] button')

    fireEvent.mouseDown(plus[plus.length - 1]!)
    fireEvent.mouseUp(document)

    expect(await screen.findByText('comment on new 2: const limit = 20')).toBeInTheDocument()
  })

  it('should offer no plus where lines cannot be commented on', () => {
    const { container } = render(<DiffFile file={FILE} />)

    expect(container.querySelector('[data-add-widget]')).toBeNull()
  })
})
