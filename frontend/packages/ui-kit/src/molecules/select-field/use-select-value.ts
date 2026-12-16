import { useCallback, useLayoutEffect, useRef, useState, type ForwardedRef } from 'react'
import { onValueWrite } from './select-value-watch'

/** The value of the hidden native select the field keeps for forms, followed however it changes: picked here, set by
 *  a form library through the ref (react-hook-form's reset writes `.value` straight to the element), or rendered by
 *  React from `value`. `choose` sets it the way a person would, firing `change` so `onChange` and `register` hear it. */
export function useSelectValue(forwarded: ForwardedRef<HTMLSelectElement>) {
  const node = useRef<HTMLSelectElement | null>(null)
  const stop = useRef<() => void>(() => undefined)
  const [value, setValue] = useState('')

  const ref = useCallback(
    (element: HTMLSelectElement | null) => {
      stop.current()
      node.current = element
      if (typeof forwarded === 'function') forwarded(element)
      else if (forwarded) forwarded.current = element
      if (!element) return
      setValue(element.value)
      const follow = () => setValue(element.value)
      element.addEventListener('change', follow)
      const stopWrites = onValueWrite(element, setValue)
      stop.current = () => {
        element.removeEventListener('change', follow)
        stopWrites()
      }
    },
    [forwarded],
  )

  // React renders a controlled or default value by selecting the option, not through `.value`.
  useLayoutEffect(() => {
    if (node.current && node.current.value !== value) setValue(node.current.value)
  })

  const choose = useCallback((next: string) => {
    const element = node.current
    if (!element) return
    element.value = next
    element.dispatchEvent(new Event('change', { bubbles: true }))
  }, [])

  return { ref, value, choose }
}
