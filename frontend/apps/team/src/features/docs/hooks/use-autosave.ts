import { useEffect, useRef } from 'react'
import { artifactActions } from '@/stores'
import { wantsSave } from '../utils/wants-save'

/** How long after the last change a draft is saved, unless its editor says otherwise. */
const AUTOSAVE_DELAY_MS = 1000

/** Saves an artifact a moment after the last change, and at once when its editor closes with a change unsaved, so
 *  nothing is lost and nobody presses Save. It watches the store, so its editor never redraws for it. A draft kept
 *  from an earlier visit is saved once its editor opens. */
export function useAutosave(id: string, save: () => void, delayMs = AUTOSAVE_DELAY_MS) {
  const latest = useRef(save)
  latest.current = save

  useEffect(() => {
    let timer = 0
    const later = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => latest.current(), delayMs)
    }
    if (wantsSave(artifactActions.get(id), undefined)) later()
    const stop = artifactActions.watch(id, (entry, was) => {
      if (wantsSave(entry, was)) later()
    })
    return () => {
      stop()
      window.clearTimeout(timer)
      latest.current()
    }
  }, [id, delayMs])
}
