import { isValidElement, type ReactNode } from 'react'
import { OverflowItem, type OverflowItemProps } from './overflow-item'

/** Whether an item of the row is kept in it before the rest. */
export const isPinned = (item: ReactNode) =>
  isValidElement<OverflowItemProps>(item) && item.type === OverflowItem && item.props.isPinned === true
