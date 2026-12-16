import type { BoardStoreApi } from '../store/create-board-store'
import { between, type Viewport } from './viewport'

/** How long the view takes to glide somewhere. */
const GLIDE_MS = 500
const eased = (t: number) => 1 - (1 - t) ** 3

/** Moves the view to `to` in a short glide, at once where less motion is asked for, and gives a way to stop it. */
export function glideView(store: BoardStoreApi, to: Viewport): () => void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    store.getState().setView(to)
    return () => {}
  }
  const from = store.getState().view
  const start = performance.now()
  let frame = requestAnimationFrame(function step(now) {
    const t = Math.min(1, (now - start) / GLIDE_MS)
    store.getState().setView(between(from, to, eased(t)))
    if (t < 1) frame = requestAnimationFrame(step)
  })
  return () => cancelAnimationFrame(frame)
}
