/** The line under the balance when there is no plan: every AI action
 *  draws from it. */
export function prepaidBalanceNote(balance: number): string {
  return balance === 0
    ? 'Empty. Add credits to keep working: every AI action draws from here.'
    : 'Every AI action draws from here. Credits never expire.'
}
