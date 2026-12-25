import { useCallback, useEffect, useMemo } from 'react'
import type { SegmentedControlOption } from '@blacksmith/ui-kit'
import { useStateParams } from '@blacksmith/common/hooks'
import { boardLayoutActions, useKeptLayout } from '@/stores'
import { oneOf } from '../utils/one-of'

interface Options<T extends string> {
  /** The ways the page offers, as its switch shows them; the first is the default. */
  layouts: readonly SegmentedControlOption<T>[]
  /** Where the page keeps the layout it was last shown in, for a plain visit to open the same way. */
  keepAs?: string
}

/** How a page's tasks are laid out, kept in the address as `?layout=`. Without one there, the page opens as it was
 *  last shown when it keeps its layout, whether picked on the switch or opened from a link, and in its first layout
 *  otherwise. */
export function useBoardLayout<T extends string>({ layouts, keepAs }: Options<T>) {
  const values = useMemo(() => layouts.map((option) => option.value), [layouts])
  const first = values[0] as T
  const kept = useKeptLayout(keepAs)
  const [params, setParams] = useStateParams({ layout: oneOf(values, kept, first) })
  const layout = oneOf(values, params.layout, first)
  const setLayout = useCallback((next: T) => setParams({ layout: next }), [setParams])

  useEffect(() => {
    if (keepAs) boardLayoutActions.keep(keepAs, layout)
  }, [keepAs, layout])

  return { layout, setLayout }
}
