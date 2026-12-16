import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import {
  SKETCH_COLORS,
  growShape,
  isShapeWorthKeeping,
  loadImage,
  pointOnImage,
  startShape,
  type Sketch,
  type SketchPoint,
  type SketchShape,
  type SketchTool,
} from '../utils/sketch'

interface Args {
  /** The screenshot, at an address a canvas may read. */
  src: string
  /** A drawing opened again; none for a fresh screenshot. */
  initial: Sketch | null
}

/**
 * The drawing editor's state: the screenshot's size, the tool and colour, the marks and the one being dragged out,
 * a label being typed where it was placed, and undo and redo. Marks are kept in the screenshot's own pixels, so they
 * land in the same place on the flattened picture whatever size the editor shows it at.
 */
export function useSketch({ src, initial }: Args) {
  const stage = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState(initial ? { width: initial.width, height: initial.height } : null)
  const [tool, setTool] = useState<SketchTool>('box')
  const [color, setColor] = useState(SKETCH_COLORS[0]!.value)
  const [shapes, setShapes] = useState<SketchShape[]>(initial?.shapes ?? [])
  const [undone, setUndone] = useState<SketchShape[]>([])
  const [draft, setDraft] = useState<{ shape: SketchShape; anchor: SketchPoint } | null>(null)
  const [typing, setTyping] = useState<{ at: SketchPoint; text: string } | null>(null)

  useEffect(() => {
    if (initial) return
    let isCurrent = true
    void loadImage(src).then(
      (image) => isCurrent && setSize({ width: image.naturalWidth, height: image.naturalHeight }),
    )
    return () => {
      isCurrent = false
    }
  }, [src, initial])

  const pointAt = (event: PointerEvent) => pointOnImage(event, stage.current!.getBoundingClientRect(), size!)
  const keep = (shape: SketchShape) => {
    if (!isShapeWorthKeeping(shape)) return
    setShapes((list) => [...list, shape])
    setUndone([])
  }
  const commitText = () => {
    if (typing) keep({ id: crypto.randomUUID(), kind: 'text', color, at: typing.at, text: typing.text.trim() })
    setTyping(null)
  }
  const undo = () => {
    setTyping(null)
    const last = shapes.at(-1)
    if (!last) return
    setShapes(shapes.slice(0, -1))
    setUndone([...undone, last])
  }
  const redo = () => {
    const next = undone.at(-1)
    if (!next) return
    setUndone(undone.slice(0, -1))
    setShapes([...shapes, next])
  }

  return {
    stage,
    size,
    tool,
    setTool: (next: SketchTool) => {
      commitText()
      setTool(next)
    },
    color,
    setColor,
    shapes: draft ? [...shapes, draft.shape] : shapes,
    typing,
    setTypingText: (text: string) => setTyping((current) => current && { ...current, text }),
    commitText,
    cancelText: () => setTyping(null),
    canUndo: shapes.length > 0,
    canRedo: undone.length > 0,
    undo,
    redo,
    clear: () => {
      setTyping(null)
      setUndone([...undone, ...[...shapes].reverse()])
      setShapes([])
    },
    onPointerDown: (event: PointerEvent<SVGSVGElement>) => {
      if (!size || event.button !== 0) return
      const at = pointAt(event)
      if (tool === 'text') {
        // The click is the label's: left to the browser, it would take focus from the box it opens, which drops it.
        event.preventDefault()
        commitText()
        setTyping({ at, text: '' })
        return
      }
      event.currentTarget.setPointerCapture(event.pointerId)
      setDraft({ shape: startShape(tool, color, at), anchor: at })
    },
    onPointerMove: (event: PointerEvent<SVGSVGElement>) => {
      if (draft) setDraft({ ...draft, shape: growShape(draft.shape, draft.anchor, pointAt(event)) })
    },
    onPointerUp: () => {
      if (draft) keep(draft.shape)
      setDraft(null)
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (typing || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return
      event.preventDefault()
      if (event.shiftKey) redo()
      else undo()
    },
    /** The drawing as it stands, to flatten and keep; null until the screenshot's size is known. */
    sketch: (size ? { ...size, shapes } : null) as Sketch | null,
  }
}

export type SketchState = ReturnType<typeof useSketch>
