import pluralize from 'pluralize'

/** What an audit entry kept of a call or change, in words: never the data, only its shape. */
export function auditSummary(details: unknown): string {
  const kept = (details ?? {}) as Record<string, unknown>
  if (typeof kept.count === 'number') return `Read ${pluralize('row', kept.count, true)}`
  if (Array.isArray(kept.changed) && kept.changed.length) return `Sent ${kept.changed.join(', ')}`
  if (typeof kept.input_tokens === 'number' && typeof kept.output_tokens === 'number') {
    return `${pluralize('token', kept.input_tokens + kept.output_tokens, true)}`
  }
  if (typeof kept.recipients === 'number') return `To ${pluralize('address', kept.recipients, true)}`
  if (typeof kept.from === 'string' && typeof kept.to === 'string') return `From ${kept.from} to ${kept.to}`
  if (Array.isArray(kept.granted)) return kept.granted.length ? kept.granted.join(', ') : 'No permissions'
  return ''
}
