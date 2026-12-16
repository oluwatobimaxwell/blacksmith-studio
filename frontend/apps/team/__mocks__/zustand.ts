// Every store made under test goes back to how it began before each test, as Zustand's testing guide sets out: a store
// is made once for the whole file, so without this one test's state would be the next one's start. Before, not after:
// a test's components are only taken down after it, and could write to a store already put back.
import { act } from '@testing-library/react'
import { beforeEach, vi } from 'vitest'
import type * as Zustand from 'zustand'

export * from 'zustand'

const actual = await vi.importActual<typeof Zustand>('zustand')
const resets = new Set<() => void>()

const createResettable = <T>(creator: Zustand.StateCreator<T>) => {
  const store = actual.create(creator)
  const initial = store.getInitialState()
  resets.add(() => store.setState(initial, true))
  return store
}

export const create = (<T>(creator?: Zustand.StateCreator<T>) =>
  creator ? createResettable(creator) : createResettable) as typeof actual.create

beforeEach(() => {
  act(() => resets.forEach((reset) => reset()))
})
