/** A typed name as the first and last names an account keeps. */
export function splitName(name: string | undefined): { first_name: string; last_name: string } {
  const [first = '', ...rest] = (name ?? '').trim().split(/\s+/)
  return { first_name: first, last_name: rest.join(' ') }
}
