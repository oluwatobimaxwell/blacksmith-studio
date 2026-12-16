interface DocumentNoticeArgs {
  errorMessage: string | null
  hasWritten: boolean
  editable: boolean
  /** Why someone who cannot change it cannot. */
  readOnlyText: string
  /** That the assistant wrote in it, and what to do next. */
  writtenText: string
}

export interface DocumentNoticeLine {
  tone: 'info' | 'danger'
  text: string
}

/** The line across the top of a document, or null for none: a refused save first, then why it cannot be changed,
 *  then that the assistant wrote in it. */
export function documentNotice({
  errorMessage,
  hasWritten,
  editable,
  readOnlyText,
  writtenText,
}: DocumentNoticeArgs): DocumentNoticeLine | null {
  if (errorMessage) return { tone: 'danger', text: errorMessage }
  if (!editable) return { tone: 'info', text: readOnlyText }
  if (hasWritten) return { tone: 'info', text: writtenText }
  return null
}
