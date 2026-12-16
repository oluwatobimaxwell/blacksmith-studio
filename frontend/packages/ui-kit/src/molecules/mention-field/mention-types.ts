/** One thing a `MentionField` offers to insert. */
export interface MentionItem {
  /** Unique among the items. */
  value: string
  /** What the list shows, and what is searched. */
  label: string
  /** Under the label, smaller; searched too. */
  description?: string
}

/** What, typed in the field, opens the list: `@`, or a prefix such as `{env.`. */
export interface MentionTrigger {
  text: string
  /** A character before the trigger that keeps it from opening the list: a letter or digit for `@`, so an email
   *  never does, or `{` so `{{` stays a brace. */
  notAfter?: RegExp
  /** What the list's search starts with: the text typed after the trigger, unless this says otherwise. */
  searchFrom?: (typed: string) => string
  /** Inserting also replaces what follows the caret up to and including this character, when it closes what was
   *  begun there: `}` for `{env.…}`. */
  closesWith?: string
}

/** A trigger typed before the caret: where it starts, and what follows it so far. */
export interface MentionBegun {
  start: number
  typed: string
  trigger: MentionTrigger
}
