import { describe, expect, it, vi } from 'vitest'
import { FileText } from 'lucide-react'
import { render, renderHook, act, screen } from '@blacksmith/test-utils'
import { useArtifactStarters } from '../../../hooks/use-artifact-starters'
import { ArtifactEmptyState } from '../artifact-empty-state'

const starter = { icon: FileText, label: 'An outline', request: 'Draft an outline.' }

describe('ArtifactEmptyState', () => {
  it('should ask the agent with a starter, then say it is on it', () => {
    const onAskAgent = vi.fn()
    const { result } = renderHook(() => useArtifactStarters(onAskAgent))
    act(() => result.current.ask(starter))

    render(
      <ArtifactEmptyState format="doc" title="Empty" description="Start" starters={[starter]} state={result.current} />,
    )

    expect(onAskAgent).toHaveBeenCalledWith('Draft an outline.')
    expect(screen.getByText(/Asked the agent for an outline/)).toBeInTheDocument()
  })

  it('should offer no starters where nobody can be asked', () => {
    const { result } = renderHook(() => useArtifactStarters(undefined))

    render(
      <ArtifactEmptyState format="doc" title="Empty" description="Start" starters={[starter]} state={result.current} />,
    )

    expect(screen.queryByRole('button', { name: 'An outline' })).not.toBeInTheDocument()
  })
})
