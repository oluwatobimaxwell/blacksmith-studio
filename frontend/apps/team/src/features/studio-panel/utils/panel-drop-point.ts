/** Marks where things are dropped on the studio panel, or on a studio chat's composer, for a drag that finds it by
 *  where the pointer is. */
export const PANEL_DROP_ATTRIBUTE = 'data-studio-panel-drop'

/** Whether the point, in the window's coordinates, is over the studio panel or a studio chat's composer: under
 *  whatever is being dragged there. */
export function isOverStudioPanel(x: number, y: number): boolean {
  return document.elementsFromPoint(x, y).some((element) => element.closest(`[${PANEL_DROP_ATTRIBUTE}]`) !== null)
}
