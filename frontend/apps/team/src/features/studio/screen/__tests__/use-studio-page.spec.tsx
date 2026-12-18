import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { sessionTarget } from '@/api/hooks/chat'
import { studioActions } from '@/stores'
import { useStudioPage } from '../hooks/use-studio-page'
import { openTab } from '../utils/tab-moves'

vi.mock('../../apps/hooks/use-outside-tabs', () => ({
  useOutsideTabs: () => ({ tabs: [], appOf: () => null, has: () => false }),
}))

const openArtifact = (view: Parameters<typeof openTab>[0], key: string) => openTab(view, 'artifacts', { artifact: key })

const page = (sessionId: string) => renderHook(() => useStudioPage(sessionTarget('p1', sessionId)))

describe('useStudioPage', () => {
  it('should open tabs beside each other, keeping them for the chat alone', () => {
    const { result } = page('open-tabs')

    act(() => result.current.open('design'))
    act(() => result.current.open('tests'))
    expect([result.current.page, result.current.tabs]).toEqual(['tests', ['design', 'tests']])

    act(() => result.current.open(null))
    expect([result.current.page, result.current.tabs]).toEqual([null, ['design', 'tests']])
  })

  it('should show the tab beside the one closed', () => {
    const { result } = page('close-tab')
    act(() => result.current.open('changes'))
    act(() => result.current.open('code'))

    act(() => result.current.close('code'))

    expect([result.current.page, result.current.tabs]).toEqual(['changes', ['changes']])
  })

  it("should keep each chat's tabs apart", () => {
    const first = page('chat-a')
    act(() => first.result.current.open('code'))

    expect(page('chat-b').result.current.page).toBeNull()
  })

  it('should open artifacts in tabs of their own, each keeping what it shows', () => {
    const { result } = page('copies')
    act(() => result.current.open('artifacts'))
    act(() => studioActions.update('copies', { artifact: 'doc:a' }))

    act(() => result.current.openNew('artifacts'))
    expect([result.current.shownKey, studioActions.get('copies').artifact]).toEqual(['artifacts~2', ''])
    act(() => studioActions.update('copies', { artifact: 'doc:b' }))

    act(() => result.current.show('artifacts'))
    expect(studioActions.get('copies').artifact).toBe('doc:a')
    act(() => result.current.show('artifacts~2'))
    expect([result.current.tabs, studioActions.get('copies').artifact]).toEqual([['artifacts', 'artifacts~2'], 'doc:b'])
  })

  it('should bring forward the tab already showing an artifact, and let go of what a closed tab kept', () => {
    const { result } = page('bring-forward')
    act(() => result.current.open('artifacts'))
    act(() => studioActions.update('bring-forward', { artifact: 'doc:a' }))
    act(() => result.current.openNew('artifacts'))
    act(() => result.current.open('code'))

    act(() => studioActions.move('bring-forward', (view) => ({ ...view, ...openArtifact(view, 'doc:a') })))
    expect(result.current.shownKey).toBe('artifacts')

    act(() => result.current.close('artifacts~2'))
    expect([result.current.tabs, studioActions.get('bring-forward').tabViews]).toEqual([['artifacts', 'code'], {}])
  })
})
