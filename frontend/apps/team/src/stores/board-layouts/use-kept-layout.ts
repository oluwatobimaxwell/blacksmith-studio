import { useBoardLayoutsStore } from './board-layouts-store'

/** The layout a board was last shown in; undefined before any, or with no key. */
export function useKeptLayout(key: string | undefined): string | undefined {
  return useBoardLayoutsStore((state) => (key ? state.layouts[key] : undefined))
}
