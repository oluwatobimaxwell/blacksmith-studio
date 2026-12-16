import type { DragEvent } from 'react'
import type { PanelDrop } from '../components/panel-drop-zone'

/** Several kinds of drop on the one zone: held over it while any is, each given the drag to take what it carries. */
export function mergedDrops(drops: readonly PanelDrop[]): PanelDrop {
  const taking = drops.filter((drop) => drop.handlers)
  const each = (name: 'onDragOver' | 'onDragLeave' | 'onDrop') => (event: DragEvent) =>
    taking.forEach((drop) => drop.handlers?.[name](event))
  return {
    isOver: drops.some((drop) => drop.isOver),
    handlers:
      taking.length > 0
        ? { onDragOver: each('onDragOver'), onDragLeave: each('onDragLeave'), onDrop: each('onDrop') }
        : undefined,
  }
}
