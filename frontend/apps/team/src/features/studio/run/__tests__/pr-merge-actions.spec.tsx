import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { PrStatus } from '@blacksmith/api'
import { PrMergeActions } from '../components/pr-merge-actions'
import type { PrStatusState } from '../hooks/use-pr-status'

const status = {
  pr_number: 4,
  status: 'open',
  mergeable_state: 'clean',
  head_sha: '',
  base_ref: 'main',
  checks: [],
  checked_at: null,
} as unknown as PrStatus
const disclosure = { isOpen: false, onOpen: vi.fn(), onClose: vi.fn() }
const pr = {
  merge: { confirm: disclosure, isMerging: false, send: vi.fn() },
  conflicts: { confirm: disclosure, isSending: false, send: vi.fn() },
  fix: { teammate: null, teammateName: 'Tunde' },
} as unknown as PrStatusState

describe('PrMergeActions', () => {
  it('should show nothing while a check holds it, as the checks above say so', () => {
    const held = { ...status, checks: [{ name: 'lint', result: 'failed' }] } as PrStatus
    render(<PrMergeActions status={held} pr={pr} prUrl={null} />)

    expect(screen.queryByRole('button', { name: /merge/i })).not.toBeInTheDocument()
  })

  it('should offer the merge once GitHub can merge it', () => {
    render(<PrMergeActions status={status} pr={pr} prUrl={null} />)

    expect(screen.getByRole('button', { name: 'Merge' })).toBeInTheDocument()
  })
})
