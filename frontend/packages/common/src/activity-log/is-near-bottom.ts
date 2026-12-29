/** How far above the bottom still counts as reading the end, for a trackpad's slack. */
const NEAR_BOTTOM_PX = 24

/** Whether a scroller is showing its last line, give or take a trackpad's slack. */
export function isNearBottom(node: HTMLElement): boolean {
  return node.scrollHeight - node.scrollTop - node.clientHeight <= NEAR_BOTTOM_PX
}
