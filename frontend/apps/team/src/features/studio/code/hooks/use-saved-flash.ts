import { useEffect, useState } from 'react'
import { SAVED_SHOWN_MS } from '../utils/file-save-copy'

/** Which file was just saved, for `SAVED_SHOWN_MS`, so its header can say so and then let it fade. */
export function useSavedFlash() {
  const [path, setPath] = useState<string | null>(null)
  useEffect(() => {
    if (!path) return
    const timer = setTimeout(() => setPath(null), SAVED_SHOWN_MS)
    return () => clearTimeout(timer)
  }, [path])
  return { savedPath: path, flash: setPath }
}
