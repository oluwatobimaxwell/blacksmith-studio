import { describe, expect, it } from 'vitest'
import type { ProjectSandboxes } from '@blacksmith/api'
import { deskComputers } from '../utils'
import { sandbox } from './sandbox-fixture'

const room = (over: Partial<ProjectSandboxes> = {}): ProjectSandboxes => ({
  in_use: 2,
  limit: 4,
  allowance: 5,
  is_full: false,
  sandboxes: [sandbox({ id: 'a', is_busy: true })],
  ...over,
})

describe('deskComputers', () => {
  it('should put every one the workspace may have on the desk: seen, elsewhere, free, then held', () => {
    const desk = deskComputers(room())

    expect(desk.map((computer) => computer.state)).toEqual(['working', 'unseen', 'free', 'free', 'held'])
    expect(desk[0]!.label).toBe('Agreements app · Working')
    expect(desk[1]!.label).toMatch(/project you can't open/)
  })

  it('should have nothing on the desk before the workspace is read', () => {
    expect(deskComputers(undefined)).toEqual([])
  })
})
