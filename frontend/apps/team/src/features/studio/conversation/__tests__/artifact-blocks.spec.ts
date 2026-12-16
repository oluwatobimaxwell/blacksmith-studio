import { describe, expect, it } from 'vitest'
import type { ArtifactStep } from '@blacksmith/common'
import type { TurnBlock } from '../utils/timeline-types'
import { withArtifactStep } from '../utils/artifact-blocks'

function card(seq: number, step: Partial<ArtifactStep>): Extract<TurnBlock, { type: 'artifact' }> {
  return {
    type: 'artifact',
    id: `run:${seq}`,
    runId: 'run',
    ref: `call-${seq}`,
    step: { tool: 'update_document', title: '', documentId: '', ...step },
  }
}

describe('withArtifactStep', () => {
  it('should keep one card for an artifact changed twice, on the latest call where it first showed', () => {
    const prose: TurnBlock = { type: 'prose', id: 'run:2', text: 'Fixing it', isTyping: false }
    const blocks = withArtifactStep([card(1, { documentId: 'doc-1' }), prose], card(3, { documentId: 'doc-1' }))

    expect(blocks).toEqual([{ ...card(3, { documentId: 'doc-1' }), id: 'run:1' }, prose])
  })

  it('should give each artifact its own card', () => {
    const blocks = withArtifactStep([card(1, { documentId: 'doc-1' })], card(2, { documentId: 'doc-2' }))

    expect(blocks).toHaveLength(2)
  })

  it('should never match new artifacts, whose ids are not known yet', () => {
    const blocks = withArtifactStep(
      [card(1, { tool: 'write_document', title: 'A' })],
      card(2, { tool: 'write_document', title: 'B' }),
    )

    expect(blocks).toHaveLength(2)
  })
})
