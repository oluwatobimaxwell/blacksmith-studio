import { describe, expect, it } from 'vitest'
import { addableApps } from '../addable-apps'

describe('addableApps', () => {
  it('should keep only the apps the chat does not work on yet', () => {
    expect(
      addableApps([
        { id: null, kind: 'repository', name: 'Repository', on_chat: true },
        { id: 'a1', kind: 'app', name: 'Roadmap', on_chat: true },
        { id: 'a2', kind: 'app', name: 'Notes', on_chat: false },
      ]),
    ).toEqual([{ id: 'a2', name: 'Notes' }])
  })
})
