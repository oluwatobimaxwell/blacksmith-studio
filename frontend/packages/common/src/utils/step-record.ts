/** A step's line read as the JSON object a tool call was kept as, or null when it is not one. */
export function parseStepRecord(line: string): Record<string, unknown> | null {
  let raw: unknown
  try {
    raw = JSON.parse(line)
  } catch {
    return null
  }
  return raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null
}

/** A field of it as trimmed text: '' for anything that is not text. */
export const stepText = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')
