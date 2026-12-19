/** A JSON file as the starters write them: two-space indents and a closing newline. */
export function jsonFile(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}
