import { describe, expect, it } from 'vitest'
import { ARTIFACT_WORDS } from '../../docs-screen/words/doc-words'
import { artifactStepFormat, artifactStepText, isNewArtifact, parseArtifactStep } from '../artifact-step'

describe('artifact steps', () => {
  it('should draw a page the agent wrote as an artifact card', () => {
    const step = parseArtifactStep(JSON.stringify({ tool: 'write_page', title: 'Rota', document_id: '' }))

    expect(step).toEqual({ tool: 'write_page', title: 'Rota', documentId: '' })
  })

  it('should tell a new page from a change to one by the id it names', () => {
    const made = { tool: 'write_page', title: 'Rota', documentId: '' } as const
    const changed = { ...made, documentId: 'd-1' }

    expect([isNewArtifact(made), isNewArtifact(changed)]).toEqual([true, false])
    expect([artifactStepText(made, ARTIFACT_WORDS), artifactStepText(changed, ARTIFACT_WORDS)]).toEqual([
      'Wrote "Rota"',
      'Changed "Rota"',
    ])
  })

  it('should keep a doc written new and a doc updated as before', () => {
    expect(isNewArtifact({ tool: 'write_document', title: 'x', documentId: '' })).toBe(true)
    expect(isNewArtifact({ tool: 'update_document', title: '', documentId: 'd-1' })).toBe(false)
  })

  it('should know the type each tool writes', () => {
    expect(artifactStepFormat({ tool: 'write_page', title: '', documentId: '' })).toBe('page')
    expect(artifactStepFormat({ tool: 'write_document', title: '', documentId: '' })).toBe('doc')
    expect(artifactStepFormat({ tool: 'update_document', title: '', documentId: 'd-1' })).toBe('doc')
  })

  it('should know a call made a new artifact only from a tool that makes them, naming none', () => {
    expect(isNewArtifact({ tool: 'write_page', title: '', documentId: '' })).toBe(true)
    expect(isNewArtifact({ tool: 'write_page', title: '', documentId: 'd-1' })).toBe(false)
    expect(isNewArtifact({ tool: 'update_document', title: '', documentId: '' })).toBe(false)
  })
})
