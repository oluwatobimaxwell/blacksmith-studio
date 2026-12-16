import { useEffect, useReducer, useRef } from 'react'
import { stackTops } from '../utils/stack-tops'

const GAP = 8

/** Where each card goes: level with what it is about, pushed down below the card above when they would overlap, and
 *  the active one (`activeKey`) level with its text whatever is above it. `measure(key)` is each card's ref, the same
 *  one every render, so its height is known and followed. */
export function useStackedTops(items: { key: string; top: number }[], activeKey: string | null) {
  const heights = useRef(new Map<string, number>())
  const observers = useRef(new Map<string, ResizeObserver>())
  const [, remeasured] = useReducer((count: number) => count + 1, 0)

  useEffect(() => () => observers.current.forEach((observer) => observer.disconnect()), [])

  const refs = useRef(new Map<string, (element: HTMLElement | null) => void>())

  const follow = (key: string) => (element: HTMLElement | null) => {
    observers.current.get(key)?.disconnect()
    observers.current.delete(key)
    if (!element) {
      refs.current.delete(key)
      return
    }
    const observer = new ResizeObserver(() => {
      if (heights.current.get(key) === element.offsetHeight) return
      heights.current.set(key, element.offsetHeight)
      remeasured()
    })
    observer.observe(element)
    observers.current.set(key, observer)
  }

  const measure = (key: string) => {
    let ref = refs.current.get(key)
    if (!ref) {
      ref = follow(key)
      refs.current.set(key, ref)
    }
    return ref
  }

  return { tops: stackTops(items, heights.current, GAP, activeKey), measure }
}
