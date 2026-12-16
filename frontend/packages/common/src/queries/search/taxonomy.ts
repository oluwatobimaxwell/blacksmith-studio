/**
 * Kind → family taxonomy, and the vocabulary the whole feature reads
 * from. Plain data, no JSX — the ranker needs the family map for its
 * facets and the palette needs the labels for its headings, and one
 * copy means the two can never drift.
 */

import type { SearchFamily, SearchKind } from './types'

export const KIND_FAMILY: Record<SearchKind, SearchFamily> = {
  task: 'work',
  sprint: 'work',
  feature: 'work',
  doc: 'knowledge',
  note: 'knowledge',
  channel: 'conversation',
  message: 'conversation',
  walkthrough: 'conversation',
  meeting: 'conversation',
  teammate: 'people',
  member: 'people',
  topic: 'learning',
  tech: 'learning',
  project: 'places',
}

/**
 * Fixed reading order. Relevance decides rows; it must not decide
 * headings, or the list reshuffles under the cursor on every
 * keystroke and nothing is ever where you last saw it.
 */
export const FAMILY_ORDER: SearchFamily[] = ['work', 'knowledge', 'conversation', 'people', 'learning', 'places']

export const FAMILY_LABEL: Record<SearchFamily, string> = {
  work: 'Work',
  knowledge: 'Docs & notes',
  conversation: 'Conversations',
  people: 'People',
  learning: 'Learning',
  places: 'Projects',
}

export const KIND_LABEL: Record<SearchKind, string> = {
  task: 'Task',
  sprint: 'Sprint',
  feature: 'Feature',
  doc: 'Doc',
  note: 'Note',
  channel: 'Channel',
  message: 'Message',
  walkthrough: 'Walkthrough',
  meeting: 'Meeting',
  teammate: 'Teammate',
  member: 'Member',
  topic: 'Topic',
  tech: 'Tech',
  project: 'Project',
}

/** Plural form, for facet rows and result counts. */
export const KIND_LABEL_PLURAL: Record<SearchKind, string> = {
  task: 'Tasks',
  sprint: 'Sprints',
  feature: 'Features',
  doc: 'Docs',
  note: 'Notes',
  channel: 'Channels',
  message: 'Messages',
  walkthrough: 'Walkthroughs',
  meeting: 'Meetings',
  teammate: 'Teammates',
  member: 'Members',
  topic: 'Topics',
  tech: 'Tech',
  project: 'Projects',
}

/**
 * What `in:` accepts. Both families and kinds are addressable, so
 * `in:docs` and `in:task` both work and neither needs explaining.
 */
export const KIND_ALIASES: Record<string, SearchKind> = {
  task: 'task',
  tasks: 'task',
  issue: 'task',
  issues: 'task',
  sprint: 'sprint',
  sprints: 'sprint',
  feature: 'feature',
  features: 'feature',
  doc: 'doc',
  docs: 'doc',
  document: 'doc',
  documents: 'doc',
  note: 'note',
  notes: 'note',
  channel: 'channel',
  channels: 'channel',
  message: 'message',
  messages: 'message',
  meeting: 'meeting',
  meetings: 'meeting',
  call: 'meeting',
  calls: 'meeting',
  teammate: 'teammate',
  teammates: 'teammate',
  agent: 'teammate',
  member: 'member',
  members: 'member',
  topic: 'topic',
  topics: 'topic',
  tech: 'tech',
  project: 'project',
  projects: 'project',
}

export const FAMILY_ALIASES: Record<string, SearchFamily> = {
  work: 'work',
  knowledge: 'knowledge',
  conversation: 'conversation',
  conversations: 'conversation',
  people: 'people',
  learning: 'learning',
  places: 'places',
}
