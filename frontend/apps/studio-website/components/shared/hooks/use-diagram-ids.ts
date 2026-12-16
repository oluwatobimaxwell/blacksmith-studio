import { useId } from 'react'

/** Ids for a diagram's lines and arrowhead, unique on the page so two diagrams never point at each other's lines. */
export function useDiagramIds() {
  const id = useId().replace(/:/g, '')
  const path = (name: string) => `${id}-${name}`
  return { path, arrow: path('arrow') }
}
