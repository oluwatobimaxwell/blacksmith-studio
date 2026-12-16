import type { ArtifactEntry } from './artifact-entry'
import { useArtifactsStore } from './artifacts-store'
import { changeEntry, settled } from './change-entry'

/** How an artifact type tells two of its drafts apart. */
type Same<D> = (a: D, b: D) => boolean

/** What else a type can say when a saved version arrives: whether a kept draft is one it can open at all, and how a
 *  draft written since lays its changes over the newer version, rather than hiding it. */
export interface TakeRules<D> {
  fits?: (draft: unknown) => boolean
  rebase?: (draft: D, base: D, server: D) => D
}

/** Editing, saving and letting go of an artifact's draft from anywhere, a save's answer arriving after its editor
 *  closed included, without subscribing. */
export const artifactActions = {
  get: (id: string): ArtifactEntry | undefined => useArtifactsStore.getState().entries[id],
  /** An editor shows it. */
  open: (id: string) => changeEntry(id, (was) => was && { ...was, holders: was.holders + 1 }),
  /** An editor that showed it closed. */
  close: (id: string) => changeEntry(id, (was) => was && settled({ ...was, holders: was.holders - 1 })),
  /** The server's version arrived: it takes the draft's place while the draft still reads as the last one taken in, so a
   *  save made elsewhere shows until somebody writes; a draft written since is kept, measured against it now, its
   *  changes laid over the newer version where the type can. A kept draft the type cannot open gives way to it. */
  take: <D>(id: string, server: D, same: Same<D>, holders = 0, rules: TakeRules<D> = {}) =>
    changeEntry(id, (was) => {
      if (!was) return { draft: server, base: server, isDirty: false, saving: 'idle', holders }
      if (rules.fits && !rules.fits(was.draft)) return { ...was, draft: server, base: server, isDirty: false }
      if (same(was.draft as D, was.base as D)) {
        // The draft already reads as it: kept as it is, so nothing that shows it redraws, as after one's own save.
        const draft = same(was.draft as D, server) ? was.draft : server
        return { ...was, draft, base: server, isDirty: false }
      }
      const draft =
        rules.rebase && !same(server, was.base as D) ? rules.rebase(was.draft as D, was.base as D, server) : was.draft
      return { ...was, draft, base: server, isDirty: !same(draft as D, server) }
    }),
  /** Somebody wrote in it; `start` is the draft to write from where nothing is held yet. */
  change: <D>(id: string, write: (was: D) => D, same: Same<D>, start: D) =>
    changeEntry(id, (was) => {
      const base = (was ? was.base : start) as D
      const draft = write((was ? was.draft : start) as D)
      return { saving: 'idle', holders: 0, ...was, draft, base, isDirty: !same(draft, base) }
    }),
  saving: (id: string) => changeEntry(id, (was) => was && { ...was, saving: 'saving' }),
  /** `written` was saved: the draft is measured against it now. */
  saved: <D>(id: string, written: D, same: Same<D>) =>
    changeEntry(
      id,
      (was) => was && settled({ ...was, base: written, isDirty: !same(was.draft as D, written), saving: 'idle' }),
    ),
  failed: (id: string) => changeEntry(id, (was) => was && { ...was, saving: 'error' }),
  /** Told each time the artifact's entry changes, with what it was. */
  watch: (id: string, listener: (entry: ArtifactEntry | undefined, was: ArtifactEntry | undefined) => void) =>
    useArtifactsStore.subscribe(({ entries }, previous) => {
      if (entries[id] !== previous.entries[id]) listener(entries[id], previous.entries[id])
    }),
}
