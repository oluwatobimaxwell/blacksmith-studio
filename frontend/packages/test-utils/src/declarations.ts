/**
 * The declarations emotion emitted for an element's own class, for one
 * state (`''` for the base rule, `':hover'`, `'::before'` and so on).
 * Read from the stylesheet rather than `getComputedStyle`, which in
 * jsdom loses shorthands such as `background: var(…)` to the CSS reset.
 */
export function declarations(el: Element | null | undefined, state = ''): Record<string, string> {
  if (!el) throw new Error('element not found')
  const classes = [...el.classList].filter((c) => c.startsWith('css-'))
  const css = [...document.querySelectorAll('style')].map((s) => s.textContent ?? '').join('')
  const out: Record<string, string> = {}
  for (const [, selectorList = '', body = ''] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = selectorList.split(',').map((s) => s.trim())
    if (!classes.some((c) => selectors.includes(`.${c}${state}`))) continue
    for (const decl of body.split(';')) {
      const at = decl.indexOf(':')
      if (at > 0) out[decl.slice(0, at).trim()] = decl.slice(at + 1).trim()
    }
  }
  return out
}
