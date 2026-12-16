import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Markdown } from './markdown'
import { Prose } from './prose'

const FENCED = ['Here you go:', '', '```ts', 'const answer: number = 42', 'export { answer }', '```'].join('\n')

describe('Markdown code blocks', () => {
  it('should render a fenced block through the code viewer', () => {
    render(<Markdown>{FENCED}</Markdown>)

    const pre = document.querySelector('pre')!
    expect(pre.textContent).toContain('const answer: number = 42')
    expect(pre.textContent).toContain('export { answer }')
    // The viewer's copy affordance is the tell that it is the viewer
    // rendering this and not the old plain <pre>.
    expect(screen.getByLabelText('Copy code')).toBeInTheDocument()
  })

  it('should highlight rather than dump the source as one blob', () => {
    render(<Markdown>{FENCED}</Markdown>)

    expect(document.querySelectorAll('pre span').length).toBeGreaterThan(3)
  })

  it('should caption the block with the language as written', () => {
    render(<Markdown>{FENCED}</Markdown>)

    expect(screen.getByText('ts')).toBeInTheDocument()
  })

  it('should keep the code readable for a language it cannot tokenise', () => {
    // Falls back to plain text — an unknown fence is no reason to
    // refuse to show the code.
    render(<Markdown>{'```rustlang\nfn main() {}\n```'}</Markdown>)

    expect(document.querySelector('pre')!.textContent).toContain('fn main() {}')
    expect(screen.getByText('rustlang')).toBeInTheDocument()
  })

  it('should still render a bare fence with no language', () => {
    render(<Markdown>{'```\njust text\n```'}</Markdown>)

    expect(document.querySelector('pre')!.textContent).toContain('just text')
  })

  it('should leave inline code inline', () => {
    // Only fenced blocks get the viewer; `foo` in a sentence must stay
    // a small inline chip, with no copy button of its own.
    render(<Markdown>{'run `npm test` first'}</Markdown>)

    expect(screen.getByText('npm test').tagName).toBe('CODE')
    expect(screen.queryByLabelText('Copy code')).not.toBeInTheDocument()
  })
})

describe('Prose', () => {
  it('should render the same markdown as a document', () => {
    render(<Prose>{'## Scope\n\n- Ship it\n- Then write it up'}</Prose>)

    expect(screen.getByRole('heading', { name: 'Scope' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('should let a caller tune it without losing the rhythm', () => {
    // `sx` merges over the document styles rather than replacing them.
    // Consent wording is set smaller than a brief and still needs its
    // headings to read as headings.
    const { container } = render(
      <Prose fontSize="13px" sx={{ p: { mb: 'xs' } }}>
        {'# Terms\n\nOne.\n\nTwo.'}
      </Prose>,
    )

    expect(container.querySelector('h1')).toHaveTextContent('Terms')
    expect(container.querySelectorAll('p')).toHaveLength(2)
  })
})
