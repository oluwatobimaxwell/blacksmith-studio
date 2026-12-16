import { renderHook } from '@testing-library/react'
import type { KeyboardEvent, ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { registerElements } from '../elements/register-elements'
import { useBoardKeys } from '../hooks/use-board-keys'
import { EMPTY_BOARD } from '../model/board-document'
import { BoardStoreContext } from '../store/board-store-context'
import { createBoardStore } from '../store/create-board-store'

registerElements()

const press = (key: string, target: EventTarget) =>
  ({
    key,
    code: '',
    target,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    preventDefault: vi.fn(),
  }) as unknown as KeyboardEvent

const setUp = () => {
  const store = createBoardStore(EMPTY_BOARD)
  const wrapper = ({ children }: { children: ReactNode }) => (
    <BoardStoreContext.Provider value={store}>{children}</BoardStoreContext.Provider>
  )
  return { store, onKeyDown: renderHook(() => useBoardKeys(), { wrapper }).result.current }
}

describe('board keys', () => {
  it('should leave keys typed into a text field around the board to it', () => {
    const { store, onKeyDown } = setUp()
    const typed = press('a', document.createElement('input'))
    onKeyDown(typed)
    expect(store.getState().tool).not.toBe('make:arrow')
    expect(typed.preventDefault).not.toHaveBeenCalled()
  })

  it('should take a tool key pressed on the board itself', () => {
    const { store, onKeyDown } = setUp()
    onKeyDown(press('a', document.createElement('div')))
    expect(store.getState().tool).toBe('make:arrow')
  })
})
