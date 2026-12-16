import type { DesignNoteComposerState } from './use-design-note-composer'

/** The ways of working on the Design page's frame, one at a time: using the page, picking an element on it, or
 *  snipping part of it. Starting one ends whichever was on. */
export function useDesignModes(composer: DesignNoteComposerState, canSnip: boolean) {
  const { snip, pick } = composer
  const browse = () => {
    if (snip.isChoosing) snip.cancel()
    if (pick.isPicking) pick.cancel()
  }
  return {
    isBrowsing: !snip.isChoosing && !pick.isPicking,
    canSnip: canSnip && snip.isSupported,
    canPick: canSnip && pick.isSupported,
    browse,
    pick: () => {
      browse()
      pick.start()
    },
    snip: () => {
      browse()
      void snip.start()
    },
  }
}

export type DesignModes = ReturnType<typeof useDesignModes>
