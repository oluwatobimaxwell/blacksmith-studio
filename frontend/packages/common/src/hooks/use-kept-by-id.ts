import { useMemo, useRef } from 'react'
import { keepById, sameJson } from '../utils/keep-by-id'

/**
 * `list`, keeping the object each item had on the last render when it reads
 * the same, and the list itself when nothing changed. For live lists rebuilt
 * from a fresh snapshot: without it every row is new and every row redraws.
 */
export function useKeptById<T>(
  list: readonly T[] | undefined,
  keyOf: (item: T) => string,
  isSame: (a: T, b: T) => boolean = sameJson,
): readonly T[] | undefined {
  const kept = useRef<readonly T[] | undefined>(undefined)
  return useMemo(() => {
    kept.current = list === undefined ? undefined : keepById(kept.current, list, keyOf, isSame)
    return kept.current
    // keyOf and isSame are read as given on each list; they are not what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list])
}
