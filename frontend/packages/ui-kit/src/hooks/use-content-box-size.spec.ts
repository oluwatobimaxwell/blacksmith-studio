import { describe, expect, it } from 'vitest'
import { renderHook } from '@blacksmith/test-utils'
import { useContentBoxSize } from './use-content-box-size'

/** jsdom never computes real layout, so `clientWidth`/`clientHeight`
 *  read 0 unless stubbed — this pins them and the element's padding to
 *  known values so the subtraction math is what's under test. */
function stubbedElement(opts: { clientWidth: number; clientHeight: number; padding: string }) {
  const el = document.createElement('div')
  el.style.padding = opts.padding
  Object.defineProperty(el, 'clientWidth', { value: opts.clientWidth })
  Object.defineProperty(el, 'clientHeight', { value: opts.clientHeight })
  document.body.appendChild(el)
  return el
}

describe('useContentBoxSize', () => {
  it("should subtract the element's own padding from its client box", () => {
    /* This is the bug the stage-fit feature actually shipped with: the
     * scale math measured the wrong box (border box, padding
     * included), so a "fill the height" target would have overflowed
     * by exactly the padding on every side. */
    const el = stubbedElement({
      clientWidth: 1000,
      clientHeight: 500,
      padding: '20px 40px',
    })
    // A real `useRef()` object keeps the same identity for the
    // component's whole lifetime — only `.current` is mutated. Built
    // once here, outside the render callback, for the same reason:
    // rebuilding `{ current: el }` fresh on every render would give
    // the hook's effect a dependency that never stops changing.
    const ref = { current: el }
    const { result } = renderHook(() => useContentBoxSize(ref))
    expect(result.current).toEqual({ width: 1000 - 80, height: 500 - 40 })
  })

  it('should report zero before any element is attached', () => {
    const ref = { current: null }
    const { result } = renderHook(() => useContentBoxSize(ref))
    expect(result.current).toEqual({ width: 0, height: 0 })
  })

  it('should read padding from computed style rather than a fixed number', () => {
    /* The stage's padding is a responsive token, resolved differently
     * per breakpoint. Reading getComputedStyle rather than trusting a
     * literal keeps the subtraction correct without this hook knowing
     * anything about breakpoints. */
    const el = stubbedElement({
      clientWidth: 400,
      clientHeight: 400,
      padding: '10px',
    })
    const smallRef = { current: el }
    const { result: withSmallPadding } = renderHook(() => useContentBoxSize(smallRef))
    expect(withSmallPadding.current).toEqual({ width: 380, height: 380 })

    el.style.padding = '50px'
    const largeRef = { current: el }
    const { result: withLargePadding } = renderHook(() => useContentBoxSize(largeRef))
    expect(withLargePadding.current).toEqual({ width: 300, height: 300 })
  })
})
