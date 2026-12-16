/** How an assignee chip names who has the work: "You" for the viewer, their name, or "Unassigned". `name` may be
 *  missing for someone no longer on the roster, who still has the work. */
export function assigneeLabel({
  isAssigned,
  isYours,
  name,
}: {
  isAssigned: boolean
  isYours: boolean
  name?: string
}): string {
  if (!isAssigned) return 'Unassigned'
  if (isYours) return 'You'
  return name || 'Assigned'
}
