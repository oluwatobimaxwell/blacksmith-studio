import pluralize from 'pluralize'

/** Sending a design back for changes: with open notes going along, they say what to change and a summary is only
 *  extra; with none, the summary is all the teammate gets, so it is needed. */
export function sendBackCopy(noteCount: number) {
  return noteCount > 0
    ? {
        label: 'Anything to add',
        helper: `The ${pluralize('open note', noteCount, true)} say what to change. Add anything they leave out.`,
        placeholder: 'Check the other pages that use this header too.',
        /** What the review keeps as what to change, when the reviewer adds nothing. */
        fallback: `${pluralize('design note', noteCount, true)} to fix.`,
      }
    : {
        label: 'What to change',
        helper: 'Be specific: what looks wrong, where, and what it should look like instead.',
        placeholder: 'The Save button sits too close to the edge on a phone; give it the same margin as the form.',
        fallback: '',
      }
}

/** The Send back button's name, with the open notes it takes along, which the badge beside it only shows. */
export function sendBackName(noteCount: number): string {
  return noteCount > 0 ? `Send back, with ${pluralize('open note', noteCount, true)}` : 'Send back'
}
