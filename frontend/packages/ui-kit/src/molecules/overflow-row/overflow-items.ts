import { Children, isValidElement, type ReactNode } from 'react'
import { isPinned } from './is-pinned'

/** A row's children as its items: each with a key that holds while others come and go, and whether it is pinned. */
export const overflowItems = (children: ReactNode) =>
  Children.toArray(children).map((node, index) => ({
    key: isValidElement(node) && node.key != null ? String(node.key) : String(index),
    isPinned: isPinned(node),
    node,
  }))
