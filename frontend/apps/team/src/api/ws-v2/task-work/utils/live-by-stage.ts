/** A chat's records, newest first: the page's list with each one the socket sent since, a new one first and a listed
 *  one changed in place unless the page's copy is further along, as `stageOf` ranks them. A state only ever moves on,
 *  so the copy further along is the newer. */
export function liveByStage<T extends { id: string }>(
  fetched: readonly T[],
  sent: readonly T[],
  stageOf: (each: T) => number,
): readonly T[] {
  return sent.reduce<readonly T[]>((listed, record) => {
    const held = listed.find((each) => each.id === record.id)
    if (!held) return [record, ...listed]
    if (stageOf(held) > stageOf(record)) return listed
    return listed.map((each) => (each.id === record.id ? record : each))
  }, fetched)
}
