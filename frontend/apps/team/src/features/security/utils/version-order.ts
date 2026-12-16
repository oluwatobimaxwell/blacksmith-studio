/** Two versions compared part by part as numbers where they are numbers: `1.1.20` comes after `1.1.9`. */
export function compareVersions(a: string, b: string): number {
  const left = a.split(/[.+-]/)
  const right = b.split(/[.+-]/)
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const x = left[index] ?? '0'
    const y = right[index] ?? '0'
    const difference = /^\d+$/.test(x) && /^\d+$/.test(y) ? Number(x) - Number(y) : x.localeCompare(y)
    if (difference !== 0) return difference
  }
  return 0
}

/** The smallest of the fixed versions that is past the one in use: what its advisory says to upgrade to. */
export function nextFixedVersion(current: string, fixedIn: readonly string[]): string | null {
  const later = fixedIn.filter((version) => compareVersions(version, current) > 0).sort(compareVersions)
  return later[0] ?? null
}
