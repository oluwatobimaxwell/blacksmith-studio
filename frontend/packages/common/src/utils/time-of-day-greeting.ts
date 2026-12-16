/**
 * Returns "Good morning" / "Good afternoon" / "Good evening" based on
 * the current local time. `greetingFor` pairs it with a name.
 *
 * Shared so the dashboard, the project page, and the moment-line hook
 * all read the same boundaries — apprentices shouldn't see a different
 * greeting on every screen.
 */
export function timeOfDayGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/** "Good morning, Ada.", or "Good morning." without a name. */
export function greetingFor(firstName: string | null | undefined): string {
  return firstName ? `${timeOfDayGreeting()}, ${firstName}.` : `${timeOfDayGreeting()}.`
}
