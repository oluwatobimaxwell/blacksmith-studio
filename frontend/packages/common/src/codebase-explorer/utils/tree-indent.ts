/** How far a tree row sits in at a depth: one step per level, in the units the rest of the kit uses. */
export function treeIndent(depth: number): string {
  return `calc(var(--chakra-space-sm) + ${depth} * 16px)`
}
