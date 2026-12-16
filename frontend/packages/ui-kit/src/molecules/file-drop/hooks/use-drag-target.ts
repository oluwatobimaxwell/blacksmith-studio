import { useRef, useState, type DragEvent } from 'react'

export interface UseDragTargetOptions {
  /** Whether a drag carrying these `dataTransfer.types` may land here. */
  accepts: (types: readonly string[]) => boolean
  onDrop: (dataTransfer: DataTransfer) => void
  isDisabled?: boolean
}

/**
 * An element that takes a drop of some kind: files, or data another part
 * of the page put on the drag. Nested enter and leave events are counted,
 * so `isDragging` doesn't flicker as the pointer crosses a child.
 */
export function useDragTarget({ accepts, onDrop, isDisabled }: UseDragTargetOptions) {
  /** What the drag over the element carries, empty when there is none: to say what dropping it would do. */
  const [dragTypes, setDragTypes] = useState<readonly string[]>([])
  const depth = useRef(0)

  const carries = (e: DragEvent<HTMLElement>) => !isDisabled && accepts(Array.from(e.dataTransfer.types))

  return {
    isDragging: dragTypes.length > 0,
    dragTypes,
    dropHandlers: {
      onDragEnter: (e: DragEvent<HTMLElement>) => {
        if (!carries(e)) return
        e.preventDefault()
        depth.current += 1
        setDragTypes(Array.from(e.dataTransfer.types))
      },
      onDragOver: (e: DragEvent<HTMLElement>) => {
        if (carries(e)) e.preventDefault()
      },
      onDragLeave: (e: DragEvent<HTMLElement>) => {
        if (!carries(e)) return
        e.preventDefault()
        depth.current = Math.max(0, depth.current - 1)
        if (depth.current === 0) setDragTypes([])
      },
      onDrop: (e: DragEvent<HTMLElement>) => {
        if (!carries(e)) return
        e.preventDefault()
        depth.current = 0
        setDragTypes([])
        onDrop(e.dataTransfer)
      },
    },
  }
}
