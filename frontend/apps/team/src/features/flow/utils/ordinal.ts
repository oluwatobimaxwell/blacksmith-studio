/** A place in line as a person reads it: 1st, 2nd, 3rd, 11th, 21st. */
export function ordinal(place: number): string {
  const lastTwo = place % 100
  if (lastTwo >= 10 && lastTwo <= 20) return `${place}th`
  const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[place % 10] ?? 'th'
  return `${place}${suffix}`
}
