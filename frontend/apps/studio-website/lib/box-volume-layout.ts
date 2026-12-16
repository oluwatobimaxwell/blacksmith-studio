const BOX = { x: 210, width: 460 }

/** Where the box volume diagram's layers sit, in its own units: the SVG scales them to its width. */
export const BOX_VOLUME_LAYOUT = {
  width: 800,
  height: 296,
  sideX: 24,
  container: { ...BOX, y: 24, height: 96 },
  volume: { ...BOX, y: 140, height: 132 },
  /** Items sit in two columns under each layer's title. */
  itemColumns: [BOX.x + 24, BOX.x + 244],
  itemTop: 64,
  itemStep: 22,
}
