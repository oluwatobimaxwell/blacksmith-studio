import type { StudioView } from './studio-view'

/** Whether `patch` changes nothing of `view`: each field the same, a list of tabs the same tabs in the same order. */
export function changesNothing(view: Partial<StudioView>, patch: Partial<StudioView>): boolean {
  return (Object.keys(patch) as (keyof StudioView)[]).every((field) => {
    const was = view[field]
    const next = patch[field]
    if (Array.isArray(was) && Array.isArray(next))
      return was.length === next.length && was.every((tab, at) => tab === next[at])
    return was === next
  })
}
