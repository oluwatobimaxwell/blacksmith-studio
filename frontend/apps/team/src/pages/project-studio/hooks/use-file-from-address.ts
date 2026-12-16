import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { OPEN_FILE_PARAM } from '@/features/studio-panel'
import { useStableCallback } from '@/shared/hooks'
import { useDropParam } from './use-drop-param'

/** A file the address asks for, such as from an artifact kept in the repository: opened on the Code tab, and taken off
 *  the address so a reload does not open it again. */
export function useFileFromAddress(openCode: (path: string) => void) {
  const [params] = useSearchParams()
  const path = params.get(OPEN_FILE_PARAM)
  const open = useStableCallback(openCode)
  const drop = useDropParam(OPEN_FILE_PARAM)

  useEffect(() => {
    if (!path) return
    open(path)
    drop()
  }, [path, open, drop])
}
