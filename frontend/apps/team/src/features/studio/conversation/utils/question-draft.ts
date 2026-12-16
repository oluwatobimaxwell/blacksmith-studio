/** One question's answer being drafted on a card. */
export interface QuestionDraft {
  /** The option labels picked: one, or any number when it takes several. */
  picked: string[]
  /** Other is picked: an answer in their own words. */
  isOther: boolean
  other: string
  notes: string
}

export const EMPTY_DRAFT: QuestionDraft = { picked: [], isOther: false, other: '', notes: '' }
