/** A curve from (fromX, fromY) to (toX, toY), level at both ends. */
export function diagramCurve(fromX: number, fromY: number, toX: number, toY: number) {
  const bend = (toX - fromX) / 2
  return `M${fromX} ${fromY}C${fromX + bend} ${fromY} ${toX - bend} ${toY} ${toX} ${toY}`
}
