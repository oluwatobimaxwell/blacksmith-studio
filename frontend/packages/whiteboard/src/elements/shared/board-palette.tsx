import { boardPaletteCss } from './board-colours'

/** The board's colours for light and dark, set once for every drawing of the board. */
export function BoardPalette() {
  return <style>{boardPaletteCss()}</style>
}
