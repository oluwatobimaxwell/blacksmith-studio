/** Where a ticket's design review stands, in a few words, wherever its stage is drawn. */
export function designReviewValue(result: string): string {
  if (result === 'approved') return 'Approved'
  if (result === 'changes_requested') return 'Changes asked for'
  return 'Not reviewed'
}
