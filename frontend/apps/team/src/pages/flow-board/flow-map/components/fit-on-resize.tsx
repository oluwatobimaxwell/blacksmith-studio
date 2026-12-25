import { useFitOnResize } from '../hooks/use-fit-on-resize'

/** Keeps the flow fitted to its space as that space changes. Draws nothing. */
export function FitOnResize() {
  useFitOnResize()
  return null
}
