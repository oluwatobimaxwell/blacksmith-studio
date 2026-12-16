import { FAMILY_LABEL, FAMILY_ORDER, KIND_FAMILY, type SearchFamily, type SearchHit } from '../../queries/search'

export interface HitGroup {
  family: SearchFamily
  label: string
  hits: SearchHit[]
  /** Before the per-family cap, so the heading can say "3 of 9". */
  total: number
}

/**
 * Group into families in fixed reading order, optionally capping each.
 *
 * The cap is what keeps the palette a launcher rather than a results
 * page: one very productive family can otherwise push every other
 * family below the fold, and the reader concludes there were no
 * people or docs when in fact there were four of each.
 */
export function groupHits(hits: SearchHit[], perFamily?: number): HitGroup[] {
  const buckets = new Map<SearchFamily, SearchHit[]>()
  for (const hit of hits) {
    const family = KIND_FAMILY[hit.kind]
    const bucket = buckets.get(family)
    if (bucket) bucket.push(hit)
    else buckets.set(family, [hit])
  }

  return FAMILY_ORDER.flatMap((family) => {
    const bucket = buckets.get(family)
    if (!bucket?.length) return []
    return [
      {
        family,
        label: FAMILY_LABEL[family],
        hits: perFamily ? bucket.slice(0, perFamily) : bucket,
        total: bucket.length,
      },
    ]
  })
}

/**
 * The list the arrow keys walk. Grouping is a visual layer only —
 * ↓ from the last row of one family lands on the first row of the
 * next, without the reader having to know a heading was crossed.
 */
export function flattenGroups(groups: HitGroup[]): SearchHit[] {
  return groups.flatMap((group) => group.hits)
}
