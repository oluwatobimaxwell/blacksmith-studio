import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Multi-key sibling of {@link useStateParam}. Reads all configured
 * keys from the URL and writes them in a single atomic
 * `setSearchParams` call so callers don't run into react-router's
 * stale-closure race (where multiple sequential `setSearchParams`
 * calls in the same tick all read the render-time snapshot and the
 * last one clobbers the others).
 *
 *   const [filters, setFilters] = useStateParams({
 *     q: '', dev: '', level: '', since: '',
 *   })
 *
 *   setFilters({ q: 'auth', dev: undefined })  // one URL write
 *
 * Each value is stored raw (string). Pass `undefined` (or a value
 * equal to the initial) to drop the key from the URL.
 */
export function useStateParams<K extends string>(
  initialValues: Record<K, string>,
): [Record<K, string>, (next: Partial<Record<K, string | undefined>>) => void] {
  const [searchParams, setSearchParams] = useSearchParams()

  const keys = useMemo(
    () => Object.keys(initialValues) as K[],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stableKey(initialValues)],
  )

  const values = useMemo(() => {
    const out = {} as Record<K, string>
    for (const key of keys) {
      const raw = searchParams.get(key)
      out[key] = raw ?? initialValues[key]
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, ...keys.map((k) => initialValues[k])])

  const persist = useCallback(
    (next: Partial<Record<K, string | undefined>>) => {
      setSearchParams(
        (current) => {
          const params = new URLSearchParams(current)
          for (const key of Object.keys(next) as K[]) {
            const value = next[key]
            const initial = initialValues[key]
            if (value === undefined || value === '' || value === initial) {
              params.delete(key)
            } else {
              params.set(key, value)
            }
          }
          return params
        },
        { replace: true },
      )
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setSearchParams, stableKey(initialValues)],
  )

  return [values, persist]
}

function stableKey(values: Record<string, string>): string {
  return Object.entries(values)
    .map(([k, v]) => `${k}=${v}`)
    .join('|')
}
