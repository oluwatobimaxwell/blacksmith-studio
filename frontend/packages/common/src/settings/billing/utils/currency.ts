/**
 * The line under the price, when the money shown and the money taken
 * are not the same.
 *
 * Which figure is the approximation depends on who is charging. When
 * the provider settles in the catalog currency the charge is exact and
 * anything else on screen is our conversion. When it settles in
 * something else the catalog figure is still the familiar one and the
 * converted one is what actually arrives. Saying "approximate" about
 * the wrong one is how a buyer reconciles their statement and
 * concludes we lied.
 *
 * Empty when both are the same money, or there is no charge figure.
 */
export function chargeNote(
  display: string,
  charge: string | undefined,
  catalog: string,
  amount: string,
  label: string,
): string {
  if (!charge || !amount || charge === display) return ''
  if (charge === catalog) return `Approximate — you are charged ${amount}.`
  return `Charged in ${label} — about ${amount} at today's rate.`
}
