import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import {
  CANVAS_SNAPSHOT_MAX_CHARS,
  CANVAS_SNAPSHOT_MESSAGE,
  CANVAS_SNAPSHOT_RESULT_MESSAGE,
  CANVAS_SNAPSHOT_TIMEOUT_MS,
} from './constants'
import { useFrameMessage } from './use-frame-message'

export type SnapshotFormat = 'png' | 'svg'

export interface CanvasSnapshot {
  /** A `data:` image. Only ever offered as a download. */
  dataUrl: string
  format: SnapshotFormat
  /** The page's size in its own pixels. */
  width: number
  height: number
}

interface SnapshotResult {
  type: typeof CANVAS_SNAPSHOT_RESULT_MESSAGE
  requestId?: unknown
  ok?: unknown
  format?: unknown
  dataUrl?: unknown
  width?: unknown
  height?: unknown
}

interface Pending {
  resolve: (snapshot: CanvasSnapshot) => void
  reject: (error: Error) => void
  timer: ReturnType<typeof setTimeout>
}

const PREFIX: Record<SnapshotFormat, string> = {
  png: 'data:image/png;base64,',
  svg: 'data:image/svg+xml',
}

let nextRequest = 0

/**
 * What the frame sent, if it is a picture and nothing else.
 *
 * A canvas is untrusted, and the one thing this does with the result is
 * put it on an anchor the reader will click — so the data URL has to be
 * an image of a known kind, of a size worth holding, with dimensions
 * that are numbers. Anything short of that is dropped, whatever it
 * claims to be.
 */
export function readSnapshot(data: unknown): CanvasSnapshot | null {
  if (!data || typeof data !== 'object') return null
  const { ok, format, dataUrl, width, height } = data as SnapshotResult
  if (ok !== true) return null
  if (format !== 'png' && format !== 'svg') return null
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith(PREFIX[format])) {
    return null
  }
  if (dataUrl.length > CANVAS_SNAPSHOT_MAX_CHARS) return null
  if (!isSize(width) || !isSize(height)) return null
  return { dataUrl, format, width, height }
}

function isSize(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

/**
 * Asks a canvas for a picture of itself and waits for it.
 *
 * The outbound half is a `postMessage` into the frame — the frame's
 * origin is opaque and cannot be named, and the request carries nothing
 * a stranger could use. The inbound half rides `useFrameMessage`, so
 * only this frame's answer is heard, and `readSnapshot` decides whether
 * what it said is a picture. A request that is never answered times
 * out rather than hanging the button.
 */
export function useCanvasSnapshot(frameRef: RefObject<HTMLIFrameElement | null>): {
  capture: () => Promise<CanvasSnapshot>
  isCapturing: boolean
} {
  const pending = useRef(new Map<string, Pending>())
  const [isCapturing, setIsCapturing] = useState(false)

  const settle = useCallback((requestId: string) => {
    const entry = pending.current.get(requestId)
    if (!entry) return null
    clearTimeout(entry.timer)
    pending.current.delete(requestId)
    setIsCapturing(pending.current.size > 0)
    return entry
  }, [])

  useFrameMessage<SnapshotResult>(frameRef, CANVAS_SNAPSHOT_RESULT_MESSAGE, (data) => {
    if (typeof data.requestId !== 'string') return
    const entry = settle(data.requestId)
    if (!entry) return
    const snapshot = readSnapshot(data)
    if (snapshot) entry.resolve(snapshot)
    else entry.reject(new Error(data.ok === true ? 'invalid' : 'refused'))
  })

  useEffect(
    () => () => {
      for (const entry of pending.current.values()) clearTimeout(entry.timer)
      pending.current.clear()
    },
    [],
  )

  const capture = useCallback(() => {
    const target = frameRef.current?.contentWindow
    if (!target) return Promise.reject(new Error('no-frame'))
    nextRequest += 1
    const requestId = `snapshot-${nextRequest}`
    return new Promise<CanvasSnapshot>((resolve, reject) => {
      const timer = setTimeout(() => {
        settle(requestId)
        reject(new Error('timeout'))
      }, CANVAS_SNAPSHOT_TIMEOUT_MS)
      pending.current.set(requestId, { resolve, reject, timer })
      setIsCapturing(true)
      target.postMessage({ type: CANVAS_SNAPSHOT_MESSAGE, requestId }, '*')
    })
  }, [frameRef, settle])

  return { capture, isCapturing }
}
