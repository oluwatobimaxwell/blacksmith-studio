import { beforeEach, describe, expect, it } from 'vitest'
import { act, screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { artifactActions } from '@/stores'
import { useArtifactsStore } from '@/stores/artifacts/artifacts-store'
import { ArtifactSaveStatus } from '../artifact-save-status'

const same = (a: { title: string }, b: { title: string }) => a.title === b.title

function saving(id: string) {
  artifactActions.take(id, { title: 'Plan' }, same, 1)
  artifactActions.change(id, (was) => ({ ...was, title: 'My plan' }), same, { title: 'Plan' })
  artifactActions.saving(id)
}

describe('ArtifactSaveStatus', () => {
  beforeEach(() => useArtifactsStore.setState({ entries: {} }))

  it('should say nothing while the artifact saves, nor once it has saved', () => {
    saving('a1')
    render(<ArtifactSaveStatus artifactId="a1" />)
    expect(screen.queryByText(/Sav/)).not.toBeInTheDocument()

    act(() => artifactActions.saved('a1', { title: 'My plan' }, same))
    expect(screen.queryByText(/Sav/)).not.toBeInTheDocument()
  })

  it('should say so when saving failed, until a save works', () => {
    saving('a1')
    render(<ArtifactSaveStatus artifactId="a1" />)

    act(() => artifactActions.failed('a1'))
    expect(screen.getByText("Couldn't save")).toBeInTheDocument()

    act(() => artifactActions.saving('a1'))
    act(() => artifactActions.saved('a1', { title: 'My plan' }, same))
    expect(screen.queryByText("Couldn't save")).not.toBeInTheDocument()
  })
})
