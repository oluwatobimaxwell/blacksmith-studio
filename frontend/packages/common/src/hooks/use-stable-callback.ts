import { useCallback, useLayoutEffect, useRef } from 'react'

/**
 * A function whose identity never changes but always calls the latest
 * `fn`. For handlers passed to memoised children: a new closure each render
 * would make every one of them redraw.
 */
export function useStableCallback<Args extends unknown[], Result>(
  fn: (...args: Args) => Result,
): (...args: Args) => Result {
  const ref = useRef(fn)
  useLayoutEffect(() => {
    ref.current = fn
  })
  return useCallback((...args: Args) => ref.current(...args), [])
}
