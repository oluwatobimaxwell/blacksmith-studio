/** The selector of the first element a new version of a page changed, as a path of children from its body, so the
 *  preview can be brought to it; null when its body did not change. Removed elements point at the parent they left. */
export function firstChange(before: string, after: string): string | null {
  const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html').body
  const path = changedPath(parse(before), parse(after))
  return path === null ? null : ['body', ...path.map((at) => `:nth-child(${at + 1})`)].join(' > ')
}

/** Where under `after` it first differs from `before`, as children's places; null when they are the same. */
function changedPath(before: Element, after: Element): number[] | null {
  if (before.isEqualNode(after)) return null
  const count = Math.max(before.children.length, after.children.length)
  for (let at = 0; at < count; at++) {
    const was = before.children[at]
    const now = after.children[at]
    if (was && now && was.isEqualNode(now)) continue
    if (!now) return []
    if (was && was.tagName === now.tagName) return [at, ...(changedPath(was, now) ?? [])]
    return [at]
  }
  return []
}
