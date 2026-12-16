import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@blacksmith/test-utils'
import { CodeViewer } from './code-viewer'

const HTML = '<div class="a">hi</div>\n<span>bye</span>'

describe('CodeViewer', () => {
  it('should render every line of the code', () => {
    render(<CodeViewer code={HTML} language="html" />)
    // Tokenising splits the source across many elements, so assert on
    // the assembled text rather than on any one node.
    const pre = document.querySelector('pre')!
    expect(pre.textContent).toContain('<div class="a">hi</div>')
    expect(pre.textContent).toContain('<span>bye</span>')
  })

  it('should tokenise rather than dump the source as one blob', () => {
    /* The whole reason for the highlighter: distinct spans are what
     * carry the per-token colours. One span would mean no highlighting
     * regardless of the theme. */
    render(<CodeViewer code={HTML} language="html" />)
    const spans = document.querySelectorAll('pre span')
    expect(spans.length).toBeGreaterThan(3)
  })

  it('should number the lines from one', () => {
    render(<CodeViewer code={HTML} language="html" />)
    const gutter = [...document.querySelectorAll('[aria-hidden="true"]')]
      .map((n) => n.textContent)
      .filter((t) => t === '1' || t === '2')
    expect(gutter).toEqual(['1', '2'])
  })

  it('should hide the gutter when line numbers are off', () => {
    render(<CodeViewer code={HTML} language="html" showLineNumbers={false} />)
    const gutter = [...document.querySelectorAll('[aria-hidden="true"]')]
      .map((n) => n.textContent)
      .filter((t) => t === '1')
    expect(gutter).toEqual([])
  })

  it('should keep line numbers out of the accessibility tree', () => {
    /* A screen reader announcing "one two three" before each line is
     * noise — and the numbers are decorative, not content. */
    render(<CodeViewer code={HTML} language="html" />)
    const gutterCell = [...document.querySelectorAll('[aria-hidden="true"]')].find((n) => n.textContent === '1')
    expect(gutterCell).toBeTruthy()
  })

  it('should offer a copy control by default', () => {
    render(<CodeViewer code={HTML} language="html" />)
    expect(screen.getByRole('button', { name: /copy code/i })).toBeInTheDocument()
  })

  it('should omit the copy control when not copyable', () => {
    render(<CodeViewer code={HTML} language="html" copyable={false} />)
    expect(screen.queryByRole('button', { name: /copy code/i })).not.toBeInTheDocument()
  })

  it('should show a label when given one', () => {
    render(<CodeViewer code={HTML} language="html" label="canvas.html" />)
    expect(screen.getByText('canvas.html')).toBeInTheDocument()
  })

  it('should drop a single trailing newline', () => {
    /* Otherwise every code block ends on a spurious blank numbered
     * line, which reads as content that is not there. */
    render(<CodeViewer code={'a\nb\n'} language="plain" />)
    const gutter = [...document.querySelectorAll('[aria-hidden="true"]')]
      .map((n) => n.textContent)
      .filter((t) => t === '1' || t === '2' || t === '3')
    expect(gutter).toEqual(['1', '2'])
  })

  it('should put the controls beside the label rather than over it', () => {
    // Floating them was fine with one; a second landed on the first,
    // and both sat on top of the caption they were meant to sit
    // beside.
    const { container } = render(<CodeViewer code="x" label="app.py" onClose={() => {}} />)

    const copy = screen.getByRole('button', { name: 'Copy code' })
    const label = screen.getByText('app.py')

    expect(container.contains(copy)).toBe(true)
    expect(copy.closest('div')).not.toBe(label.closest('div'))
    expect(screen.getByRole('button', { name: 'Close file' })).toBeInTheDocument()
  })

  it('should render a footer below the code when given one', () => {
    render(<CodeViewer code="x" footer={<span>27 lines</span>} />)

    expect(screen.getByText('27 lines')).toBeInTheDocument()
  })

  it('should not leak Prism token names into the DOM as classes', () => {
    // Prism names token types after what they are — `table`,
    // `italic`, `bold` — and a bare class of that name is a utility
    // class in any app carrying Tailwind. `.table` is `display:
    // table`, which broke a TOML section header into three stacked
    // rows under one line number.
    const { container } = render(<CodeViewer code={'[tool.poetry]\nname = "clinic"'} language="toml" />)

    // Chakra's own spans carry emotion classes, which are fine; what
    // must not appear is a Prism token name.
    const leaked = container.querySelectorAll('pre .token, pre .table')

    expect(leaked).toHaveLength(0)
  })

  it('should render plain text without a language', () => {
    render(<CodeViewer code="just some text" />)
    expect(document.querySelector('pre')!.textContent).toContain('just some text')
  })

  it('should mark the lines it is given, and only those', () => {
    const { container } = render(<CodeViewer code={'a = 1\nb = 2\nc = 3\n'} markedLines={new Set([2])} />)

    const marked = container.querySelectorAll('[data-marked]')
    expect(marked).toHaveLength(1)
    expect(marked[0]).toHaveTextContent('b = 2')
  })

  it('should count from the first line number it is given', () => {
    render(<CodeViewer code={'a\nb'} firstLineNumber={40} />)

    expect(document.querySelector('pre')!.textContent).toContain('41')
  })

  it('should open the line widget under a run of lines dragged down the gutter', () => {
    render(
      <CodeViewer
        code={'one\ntwo\nthree\nfour'}
        lineWidget={(range) => <div>{`picked ${range.start}-${range.end}: ${range.code}`}</div>}
      />,
    )

    fireEvent.mouseDown(screen.getByText('2'), { button: 0 })
    fireEvent.mouseEnter(screen.getByText('three').closest('div')!)
    fireEvent.mouseUp(window)

    expect(screen.getByText('picked 2-3: two\nthree', { normalizer: (text) => text })).toBeInTheDocument()
  })

  it('should stretch the last pick to a line shift-clicked', () => {
    render(
      <CodeViewer
        code={'one\ntwo\nthree\nfour'}
        lineWidget={(range) => <div>{`picked ${range.start}-${range.end}`}</div>}
      />,
    )

    fireEvent.mouseDown(screen.getByText('1'), { button: 0 })
    fireEvent.mouseUp(window)
    fireEvent.mouseDown(screen.getByText('4'), { button: 0, shiftKey: true })

    expect(screen.getByText('picked 1-4')).toBeInTheDocument()
  })

  it('should let the picked lines go when the widget closes', () => {
    render(<CodeViewer code={'one\ntwo'} lineWidget={(_, close) => <button onClick={close}>Cancel</button>} />)

    fireEvent.mouseDown(screen.getByText('1'), { button: 0 })
    fireEvent.mouseUp(window)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument()
    expect(document.querySelector('[data-picked]')).toBeNull()
  })
})
