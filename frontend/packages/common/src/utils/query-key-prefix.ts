/** The part of a generated query key every variant of its endpoint shares, whatever its query or path: for
 *  invalidating all of them at once. An empty query value never matches a real one, so it is no prefix. */
export function queryKeyPrefix(queryKey: readonly [{ _id: string }, ...unknown[]]): [{ _id: string }] {
  return [{ _id: queryKey[0]._id }]
}
