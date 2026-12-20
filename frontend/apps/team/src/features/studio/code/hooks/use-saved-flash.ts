import { useEffect, useState } from 'react'
import { SAVED_SHOWN_MS } from '../utils/file-save-copy'

/** Which file was just saved, by its draft key, for `SAVED_SHOWN_MS`, so its header can say so and then let it fade. */
export function useSavedFlash() {
  const [key, setKey] = useState<string | null>(null)
  useEffect(() => {
    if (!key) return
    const timer = setTimeout(() => setKey(null), SAVED_SHOWN_MS)
    return () => clearTimeout(timer)
  }, [key])
  return { savedKey: key, flash: setKey }
}
