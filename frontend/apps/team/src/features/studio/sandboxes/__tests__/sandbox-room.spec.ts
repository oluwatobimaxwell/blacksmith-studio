import { describe, expect, it } from 'vitest'
import type { ProjectSandboxes } from '@blacksmith/api'
import { sandboxHeld, sandboxLimitWords, sandboxNote } from '../utils/sandbox-room'
import { sandbox } from './sandbox-fixture'

const room = (over: Partial<ProjectSandboxes> = {}): ProjectSandboxes => ({
  in_use: 3,
  limit: 4,
  allowance: 4,
  is_full: false,
  sandboxes: [sandbox()],
  ...over,
})

describe('sandbox room', () => {
  it('should hold back what the workspace may have but the server will not run', () => {
    expect(sandboxHeld(room({ limit: 2, in_use: 2 }))).toBe(2)
    expect(sandboxHeld(room({ limit: 2, in_use: 3 }))).toBe(1)
    expect(sandboxHeld(room())).toBe(0)
    expect(sandboxHeld(room({ limit: null }))).toBe(0)
  })

  it('should say where the limit comes from', () => {
    expect(sandboxLimitWords(room())).toMatch(/^A workspace may have 4 running at once/)
    expect(sandboxLimitWords(room({ limit: 2 }))).toBe(
      'This server runs 2 at once, fewer than the 4 a workspace may have.',
    )
    expect(sandboxLimitWords(room({ limit: null }))).toMatch(
      /^A workspace may have 4 at once. This server holds no turn back/,
    )
  })

  it('should say what freeing does under the limit, and alone before the list is read', () => {
    expect(sandboxNote(room({ limit: 2 }))).toMatch(
      /^This server runs 2 at once.* Freeing an agent computer keeps its work/,
    )
    expect(sandboxNote(undefined)).toMatch(/^Freeing an agent computer keeps its work/)
  })
})
