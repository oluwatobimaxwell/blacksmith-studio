import type { MentionBegun, MentionTrigger } from './mention-types'

/** The trigger begun nearest before the caret, with nothing but unspaced text after it; none when there is none. */
export function mentionAt(
  value: string,
  caret: number | null,
  triggers: readonly MentionTrigger[],
): MentionBegun | null {
  if (caret === null) return null
  const begun = triggers.flatMap((trigger) => {
    const start = value.lastIndexOf(trigger.text, caret - trigger.text.length)
    if (start < 0 || trigger.notAfter?.test(value[start - 1] ?? '')) return []
    const typed = value.slice(start + trigger.text.length, caret)
    const stops = [trigger.text[0], trigger.closesWith].filter(Boolean) as string[]
    return /\s/.test(typed) || stops.some((each) => typed.includes(each)) ? [] : [{ start, typed, trigger }]
  })
  return begun.sort((a, b) => b.start - a.start)[0] ?? null
}
