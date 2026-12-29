import { useCallback } from 'react'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'

/** Where an app's page is. */
export function useAppLink() {
  const p = useBuildPath()
  return useCallback((appId: string) => ({ to: p.build(Path.AppDetail, { appId }) }), [p])
}
