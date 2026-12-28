/** "by Tobi · 4:43 AM", or the time alone when Flow moved it on itself. */
export function flowMoveByline(byName: string, time: string): string {
  return [byName && `by ${byName}`, time].filter(Boolean).join(' · ')
}
