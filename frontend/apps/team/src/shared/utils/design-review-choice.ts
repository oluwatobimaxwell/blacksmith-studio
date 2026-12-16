/** Whether a ticket goes through design review, as the ticket form offers it. `auto` follows its kind of work. */
export type DesignReviewChoice = 'auto' | 'yes' | 'no'

export const DESIGN_REVIEW_CHOICES: { value: DesignReviewChoice; label: string }[] = [
  { value: 'auto', label: 'As its kind of work says' },
  { value: 'yes', label: 'Needs a design review' },
  { value: 'no', label: 'No design review' },
]

/** The stored answer (null follows the kind of work) as the form's choice. */
export function designReviewChoiceOf(needed: boolean | null | undefined): DesignReviewChoice {
  return needed === true ? 'yes' : needed === false ? 'no' : 'auto'
}

/** The form's choice as the stored answer. */
export function designReviewNeededOf(choice: DesignReviewChoice): boolean | null {
  return choice === 'yes' ? true : choice === 'no' ? false : null
}
