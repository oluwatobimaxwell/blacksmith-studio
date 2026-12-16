/** What was typed in design review's address bar, as an address to open: a path is taken on the test environment,
 *  and a bare host gets https. */
export function designAddress(typed: string, base: string): string {
  const value = typed.trim()
  if (!value) return base
  if (value.startsWith('/')) return new URL(value, base).toString()
  if (/^https?:\/\//i.test(value)) return value
  return `https://${value}`
}
