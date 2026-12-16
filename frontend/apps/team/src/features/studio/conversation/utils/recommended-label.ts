const RECOMMENDED = ' (Recommended)'

/** An option's label as shown on its own: its name, and whether the teammate would take it. */
export function recommendedLabel(label: string): { name: string; isRecommended: boolean } {
  return label.endsWith(RECOMMENDED)
    ? { name: label.slice(0, -RECOMMENDED.length), isRecommended: true }
    : { name: label, isRecommended: false }
}
