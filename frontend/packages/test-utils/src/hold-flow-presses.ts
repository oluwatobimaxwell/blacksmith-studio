/**
 * Keeps a test's mouse press inside a React Flow canvas from reaching
 * the flow's drag and pan. Those read `event.view.document`, and
 * user-event's events have no `view` (and won't take one), so a click
 * on a flow threw uncaught and spilled into whichever spec ran next.
 * A browser's events always have a view, so only a test's are held;
 * the click that follows still lands, and no spec drags a flow.
 */
export function holdFlowPresses(): void {
  document.addEventListener(
    'mousedown',
    (event) => {
      if (!event.view && event.target instanceof Element && event.target.closest('.react-flow')) event.stopPropagation()
    },
    true,
  )
}
