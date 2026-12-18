import { useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'

/** Where an app's detail page is, carrying the list's own way back so closing both returns to where Apps was opened. */
export function useAppLink() {
  const p = useBuildPath()
  const { state } = useLocation()
  return useCallback((appId: string) => ({ to: p.build(Path.AppDetail, { appId }), state }), [p, state])
}
