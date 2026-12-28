import { useBoardLayoutsStore } from './board-layouts-store'

/** Keeps the layout a board was last shown in. */
export const boardLayoutActions = {
  keep: (key: string, layout: string) =>
    useBoardLayoutsStore.setState(({ layouts }) =>
      layouts[key] === layout ? {} : { layouts: { ...layouts, [key]: layout } },
    ),
}
