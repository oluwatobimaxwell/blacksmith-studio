import type { ReactNode } from 'react'

/** Who wrote a comment or a suggestion, and when, already put into words. */
export interface CommentAuthorView {
  name: string
  avatarUrl?: string
  when: string
}

export interface CommentView {
  id: string
  author: CommentAuthorView
  body: string
}

/** A change suggested in a thread, to accept or reject; `change` puts it into words where the artifact does not show
 *  it in place. */
export interface SuggestionView {
  id: string
  change?: ReactNode
  onAccept: () => void
  onReject: () => void
}

export interface CommentThreadView {
  id: string
  quote: string
  isResolved: boolean
  comments: CommentView[]
  /** Said while the agent is answering, such as "Agent is working on it"; none once it has. */
  working?: string
  suggestions: SuggestionView[]
}

/** One card in the margin, and how far down the view the part it is about sits. */
export interface CommentMarginItem {
  key: string
  top: number
  node: ReactNode
}

export type CommentsFilter = 'open' | 'resolved' | 'all'
