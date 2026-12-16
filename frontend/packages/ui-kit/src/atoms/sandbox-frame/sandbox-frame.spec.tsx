import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { SandboxFrame } from './sandbox-frame'
import { buildSrcdoc } from './build-srcdoc'
import { colors } from '../../theme/colors'

const HTML = '<svg viewBox="0 0 10 10"><rect width="5" height="5"/></svg>'

function frame() {
  render(<SandboxFrame html={HTML} title="Service topology" />)
  return screen.getByTitle('Service topology')
}

describe('SandboxFrame', () => {
  it('should give the document an opaque origin', () => {
    /* `allow-same-origin` alongside `allow-scripts` is equivalent to no
     * sandbox at all — the frame can reach `window.frameElement` and
     * strip its own `sandbox` attribute. This assertion is the one that
     * must never be relaxed. */
    expect(frame().getAttribute('sandbox')).not.toContain('allow-same-origin')
  })

  it('should let forms behave like forms', () => {
    /* Without this the `submit` event never fires, so an agent-built
     * search box or settings panel silently does nothing. Safe because
     * `form-action 'none'` refuses the submission itself. */
    expect(frame().getAttribute('sandbox')).toContain('allow-forms')
  })

  it('should grant nothing beyond scripts and forms', () => {
    const sandbox = frame().getAttribute('sandbox') ?? ''
    for (const capability of [
      'allow-same-origin',
      'allow-popups',
      'allow-modals',
      'allow-top-navigation',
      'allow-downloads',
      'allow-pointer-lock',
    ]) {
      expect(sandbox).not.toContain(capability)
    }
  })

  it('should deny every delegatable browser feature', () => {
    expect(frame().getAttribute('allow')).toBe('')
  })

  it('should send no referrer', () => {
    expect(frame().getAttribute('referrerpolicy')).toBe('no-referrer')
  })

  it('should inject the document rather than fetch it from a url', () => {
    /* A url would give the canvas a real origin, which is exactly what
     * the sandbox denies it. */
    const el = frame()
    expect(el.getAttribute('srcdoc')).toContain(HTML)
    expect(el.getAttribute('src')).toBeNull()
  })
})

describe('buildSrcdoc', () => {
  it('should let the host ask the document for a picture of itself', () => {
    /* The host cannot draw a document it is not allowed to read; the
     * document draws itself and posts the pixels back. */
    expect(buildSrcdoc(HTML, 'light')).toContain('blacksmith:canvas-snapshot')
    expect(buildSrcdoc(HTML, 'light')).toContain('foreignObject')
  })

  it('should let the host repaint the document without replacing it', () => {
    /* Colour mode is pushed in as a message rather than folded into the
     * srcdoc: assigning srcdoc re-navigates the frame, so a theme
     * toggle would restart every canvas in the thread and discard
     * whatever the reader had typed into them. */
    expect(buildSrcdoc(HTML, 'light')).toContain('blacksmith:canvas-theme')
  })

  it('should build the document at the mode it is given', () => {
    expect(buildSrcdoc(HTML, 'light')).not.toEqual(buildSrcdoc(HTML, 'dark'))
  })

  it('should declare the policy before any agent content', () => {
    /* A CSP declared after content has been parsed does not apply to
     * it, so ordering is load-bearing rather than cosmetic. */
    const doc = buildSrcdoc(HTML, 'light')
    expect(doc.indexOf('Content-Security-Policy')).toBeLessThan(doc.indexOf(HTML))
  })

  it('should tell the document which way to render itself', () => {
    // The whole of the new theming contract: a canvas declares its own
    // `:root` and `[data-theme="dark"]` tokens and reads this to pick
    // between them, which is what makes it a document rather than a
    // fragment that only works inside this wrapper.
    expect(buildSrcdoc(HTML, 'dark')).toContain('<html data-theme="dark">')
    expect(buildSrcdoc(HTML, 'light')).toContain('<html data-theme="light">')
  })

  it('should still carry the palette older canvases style from', () => {
    // Canvases written against the host-injected vars already exist in
    // every thread; dropping the palette would repaint all of them.
    expect(buildSrcdoc(HTML, 'light')).toContain('--canvas-bg')
  })

  it('should declare the policy before the root element', () => {
    // Wrapping the document in real <html>/<head> tags must not push
    // the CSP behind anything the parser acts on first.
    const doc = buildSrcdoc(HTML, 'light')
    expect(doc.indexOf('Content-Security-Policy')).toBeLessThan(doc.indexOf('<body>'))
  })

  it('should block every network destination', () => {
    const doc = buildSrcdoc(HTML, 'light')
    expect(doc).toContain("default-src 'none'")
    expect(doc).toContain("connect-src 'none'")
  })

  it('should not permit eval', () => {
    expect(buildSrcdoc(HTML, 'light')).not.toContain('unsafe-eval')
  })

  it('should restrict images and fonts to inline data', () => {
    const doc = buildSrcdoc(HTML, 'light')
    expect(doc).toContain('img-src data:')
    expect(doc).toContain('font-src data:')
  })

  it('should pass the theme in as values the document can read', () => {
    /* Custom properties do not cross an iframe boundary and the frame
     * can read nothing from the app, so the palette has to be written
     * into the document. Asserted against `theme/colors` rather than
     * literal hexes: the point is that the two agree, and a pinned
     * literal would pass while the canvas drifted away from the kit. */
    expect(buildSrcdoc(HTML, 'light')).toContain(`--canvas-ink: ${colors.slate[900]}`)
    expect(buildSrcdoc(HTML, 'dark')).toContain('--canvas-ink: #ffffff')
  })
})
