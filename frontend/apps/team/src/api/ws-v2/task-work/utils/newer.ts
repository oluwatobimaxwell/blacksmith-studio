/** The newer of a copy held and one just sent, by `stamp`. The sent one wins
 *  a tie, and anything beats nothing. */
export function newer<T>(held: T | null | undefined, sent: T, stamp: (copy: T) => string | null | undefined): T {
  if (held == null) return sent
  return (stamp(sent) ?? '') >= (stamp(held) ?? '') ? sent : held
}
