import { useEffect, useRef } from 'react'

/** Brings a line into the middle of the scrolling code once it is drawn, and again when the line or the code changes. */
export function useFocusLine(line: number | undefined, code: string) {
  const ref = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!line) return
    ref.current?.querySelector(`[data-line="${line}"]`)?.scrollIntoView({ block: 'center' })
  }, [line, code])
  return ref
}
