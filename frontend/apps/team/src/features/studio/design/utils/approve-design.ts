import pluralize from 'pluralize'

/** What approving the design is confirmed with: warned when notes are still open, which approving leaves as they are. */
export function approveDesignCopy(openNoteCount: number): string {
  const after = 'The ticket can merge once every check before it has passed.'
  return openNoteCount > 0
    ? `${pluralize('design note', openNoteCount, true)} ${openNoteCount === 1 ? 'is' : 'are'} still open, and approving leaves ${openNoteCount === 1 ? 'it' : 'them'} open. ${after}`
    : after
}
