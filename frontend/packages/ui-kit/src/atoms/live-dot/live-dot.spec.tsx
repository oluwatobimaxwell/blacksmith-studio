import { describe, expect, it } from 'vitest'
import { render } from '@blacksmith/test-utils'
import { LiveDot } from './live-dot'

describe('LiveDot', () => {
  it('should render a span element', () => {
    const { container } = render(<LiveDot />)
    expect(container.querySelector('span')).toBeInTheDocument()
  })

  it('should accept all four intent values without errors', () => {
    const intents = ['primary', 'success', 'warning', 'danger'] as const
    for (const intent of intents) {
      const { container, unmount } = render(<LiveDot intent={intent} />)
      expect(container.firstChild).toBeInTheDocument()
      unmount()
    }
  })

  it('should pulse the working dot without being asked', () => {
    const { container: working } = render(<LiveDot intent="working" />)
    const { container: still } = render(<LiveDot intent="success" />)

    expect(working.querySelector('span')?.className).not.toBe(still.querySelector('span')?.className)
  })

  it('should accept sm and md sizes', () => {
    const { container: sm } = render(<LiveDot size="sm" />)
    expect(sm.firstChild).toBeInTheDocument()
    const { container: md } = render(<LiveDot size="md" />)
    expect(md.firstChild).toBeInTheDocument()
  })

  it('should still render when pulse is explicitly disabled', () => {
    const { container } = render(<LiveDot pulse={false} />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should draw a different halo on an always-dark surface', () => {
    /** The default ring is ink, which over the near-black outer rail
     *  is an animation nobody sees. */
    const { container: onLight } = render(<LiveDot pulse />)
    const { container: onDark } = render(<LiveDot pulse onDark />)

    const animationOf = (el: HTMLElement) => el.querySelector('span')?.className ?? ''

    expect(animationOf(onLight as HTMLElement)).not.toBe(animationOf(onDark as HTMLElement))
  })

  it('should match snapshot', () => {
    const { container } = render(<LiveDot pulse={false} />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
