/** Words an account's display name can start with that are nobody's first name. */
const NOT_NAMES = new Set(['a', 'an', 'mr', 'mrs', 'ms', 'my', 'the'])

/** Whether a word can be used to greet somebody. */
export function looksLikeAName(word: string): boolean {
  return /^\p{L}/u.test(word) && !NOT_NAMES.has(word.toLowerCase())
}
