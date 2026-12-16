/** A new element's id: `e` and the number after the highest one on the board, so ids carry no words. */
export function nextId(taken: Iterable<string>): string {
  let highest = 0
  for (const id of taken) {
    const match = /^e(\d+)$/.exec(id)
    if (match) highest = Math.max(highest, Number(match[1]))
  }
  return `e${highest + 1}`
}
