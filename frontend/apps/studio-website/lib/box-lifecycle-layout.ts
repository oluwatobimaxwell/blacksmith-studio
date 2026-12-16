/** Where the box lifecycle diagram's boxes sit, in its own units: the SVG scales them to its width. */
const BOX = { top: 56, width: 176, height: 64, step: 232 }
const xs = [0, 1, 2, 3].map((index) => 24 + index * BOX.step)
const middleY = BOX.top + BOX.height / 2
const bottomY = BOX.top + BOX.height
const centre = (index: number) => xs[index]! + BOX.width / 2

export const BOX_LIFECYCLE_LAYOUT = {
  width: 900,
  height: 272,
  xs,
  top: BOX.top,
  boxWidth: BOX.width,
  boxHeight: BOX.height,
  labelY: BOX.top - 16,
  /** Left to right: a new box from the base, then to suspended, then to archived. */
  forward: [0, 1, 2].map((index) => `M${xs[index]! + BOX.width} ${middleY}H${xs[index + 1]}`),
  /** Back to work from the server's disk: a short loop under the boxes. */
  resume: `M${centre(2)} ${bottomY}C${centre(2)} ${bottomY + 70} ${centre(1)} ${bottomY + 70} ${centre(1)} ${bottomY}`,
  /** Back to work from the bucket: a longer loop under that one. */
  restore: `M${centre(3)} ${bottomY}C${centre(3)} ${bottomY + 150} ${centre(1)} ${bottomY + 150} ${centre(1)} ${bottomY}`,
  resumeLabel: { x: (centre(1) + centre(2)) / 2, y: bottomY + 72 },
  restoreLabel: { x: (centre(1) + centre(3)) / 2 + 60, y: bottomY + 132 },
}
