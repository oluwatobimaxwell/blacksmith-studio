import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { artifactActions } from '../artifact-actions'
import { useArtifactsStore } from '../artifacts-store'
import { keepUnsaved } from '../keep-unsaved'
import { useArtifactDraftOf } from '../use-artifact-draft-of'
import { useArtifactSaveState } from '../use-artifact-save-state'

interface Note {
  title: string
}
const same = (a: Note, b: Note) => a.title === b.title
const rename = (title: string) => (was: Note) => ({ ...was, title })

beforeEach(() => useArtifactsStore.setState({ entries: {} }))

describe('artifactActions', () => {
  it('should take a newer saved version in place of a draft nobody has written in', () => {
    artifactActions.take('a1', { title: 'Plan' }, same, 1)
    artifactActions.take('a1', { title: 'Plan, by the agent' }, same)

    expect(artifactActions.get('a1')?.draft).toEqual({ title: 'Plan, by the agent' })
  })

  it('should keep a draft written since, measured against the newer version', () => {
    artifactActions.take('a1', { title: 'Plan' }, same, 1)
    artifactActions.change('a1', rename('My plan'), same, { title: 'Plan' })
    artifactActions.take('a1', { title: 'Plan, by the agent' }, same)

    expect(artifactActions.get('a1')).toMatchObject({ draft: { title: 'My plan' }, isDirty: true })
  })

  it('should lay a draft written since over the newer version where its type can', () => {
    const rebase = (draft: Note, _base: Note, server: Note) => ({ title: `${draft.title} + ${server.title}` })
    artifactActions.take('a1', { title: 'Plan' }, same, 1)
    artifactActions.change('a1', rename('Mine'), same, { title: 'Plan' })
    artifactActions.take('a1', { title: 'Agent' }, same, 0, { rebase })

    expect(artifactActions.get('a1')).toMatchObject({ draft: { title: 'Mine + Agent' }, isDirty: true })
  })

  it('should give way to the saved version when the kept draft is not one its type can open', () => {
    artifactActions.take('a1', { title: 'Plan' }, same, 1)
    artifactActions.change('a1', rename('Board draft'), same, { title: 'Plan' })
    artifactActions.take('a1', { title: 'Plan' }, same, 0, { fits: () => false })

    expect(artifactActions.get('a1')).toMatchObject({ draft: { title: 'Plan' }, isDirty: false })
  })

  it('should be saved once what was written is saved, and say so', () => {
    const state = renderHook(() => useArtifactSaveState('a1'))
    artifactActions.take('a1', { title: 'Plan' }, same, 1)

    act(() => artifactActions.change('a1', rename('My plan'), same, { title: 'Plan' }))
    expect(state.result.current).toBe('unsaved')
    act(() => artifactActions.saving('a1'))
    expect(state.result.current).toBe('saving')
    act(() => artifactActions.saved('a1', { title: 'My plan' }, same))
    expect(state.result.current).toBe('saved')
  })

  it('should let go of an artifact once no editor shows it and nothing is unsaved', () => {
    artifactActions.take('a1', { title: 'Plan' }, same, 1)

    artifactActions.close('a1')

    expect(artifactActions.get('a1')).toBeUndefined()
  })

  it("should redraw a reader only for its own artifact's draft, not for saving", () => {
    artifactActions.take('a1', { title: 'Plan' }, same, 1)
    let renders = 0
    renderHook(() => {
      renders += 1
      return useArtifactDraftOf<Note>('a1')
    })

    act(() => artifactActions.take('a2', { title: 'Other' }, same, 1))
    act(() => artifactActions.saving('a1'))

    expect(renders).toBe(1)
  })

  it('should keep between visits only the drafts not yet saved', () => {
    artifactActions.take('a1', { title: 'Plan' }, same, 1)
    artifactActions.take('a2', { title: 'Notes' }, same, 1)
    artifactActions.change('a2', rename('My notes'), same, { title: 'Notes' })
    artifactActions.saving('a2')

    const kept = keepUnsaved(useArtifactsStore.getState())

    expect(Object.keys(kept.entries)).toEqual(['a2'])
    expect(kept.entries.a2).toMatchObject({ holders: 0, saving: 'idle' })
  })
})
