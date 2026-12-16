import pluralize from 'pluralize'
import type { ProjectDocument } from '@blacksmith/api'
import { ARTIFACT_TYPES, ARTIFACT_WORDS, artifactMark, isUploadedFile } from '@blacksmith/common/docs-screen'

/** The EM and PM's foundation docs, in the order a project is read: first among the docs. */
const PROJECT_KINDS = [
  'executive_summary',
  'goals',
  'project_plan',
  'requirements',
  'features',
  'journey',
  'product_info',
]

const FILES = 'Files'

export interface DocsSidebarRow<To = string> {
  doc: ProjectDocument
  /** Where it opens: an address, or, where it opens in place, what opens it. */
  to: To
  /** Under its title: its sprint, and whether that sprint is yet to start. */
  meta?: string
  isActive: boolean
}

export interface DocsSidebarGroup<To = string> {
  title: string
  rows: DocsSidebarRow<To>[]
}

/** The group an artifact is listed in: its type's, or Files for an uploaded one. */
const groupOf = (doc: ProjectDocument) => (isUploadedFile(doc) ? FILES : artifactMark(doc.format).plural)

const ORDER = [...ARTIFACT_TYPES.map((type) => artifactMark(type).plural), FILES]

/** Foundation docs first, in reading order; the rest as they came. */
const readingOrder = (doc: ProjectDocument) => {
  const index = PROJECT_KINDS.indexOf(doc.kind)
  return index === -1 ? PROJECT_KINDS.length : index
}

function sprintLine(doc: ProjectDocument): string | undefined {
  if (!doc.sprint) return undefined
  return doc.is_upcoming ? `Sprint ${doc.sprint.number} · upcoming` : `Sprint ${doc.sprint.number}`
}

/** Every artifact in a sidebar, by its type in a fixed order and uploaded files last, foundation docs first among the
 *  docs, the open one marked. */
export function docsSidebarGroups<To>(
  docs: readonly ProjectDocument[],
  toOf: (doc: ProjectDocument) => To,
  isOpen: (doc: ProjectDocument, to: To) => boolean,
): DocsSidebarGroup<To>[] {
  const groups = ORDER.map((title): DocsSidebarGroup<To> => ({ title, rows: [] }))
  for (const doc of docs) {
    const to = toOf(doc)
    groups
      .find((group) => group.title === groupOf(doc))
      ?.rows.push({ doc, to, meta: sprintLine(doc), isActive: isOpen(doc, to) })
  }
  for (const group of groups) group.rows.sort((a, b) => readingOrder(a.doc) - readingOrder(b.doc))
  return groups.filter((group) => group.rows.length > 0)
}

/** Every artifact, or only those not read yet. */
export type DocsView = 'all' | 'unread'

export interface DocsViewRow<To = string> {
  view: DocsView
  label: string
  to: To
  meta?: string
  isActive: boolean
}

/** The views above the groups: every artifact, or only those not read yet, with how many; `shown` marked, none while
 *  neither list is shown. */
export function docsSidebarViews<To>(
  unreadCount: number,
  shown: DocsView | null,
  toOf: (view: DocsView) => To,
): DocsViewRow<To>[] {
  return [
    { view: 'all', label: `All ${ARTIFACT_WORDS.docs}`, to: toOf('all'), isActive: shown === 'all' },
    {
      view: 'unread',
      label: 'Unread',
      to: toOf('unread'),
      meta: unreadCount ? pluralize(ARTIFACT_WORDS.doc, unreadCount, true) : undefined,
      isActive: shown === 'unread',
    },
  ]
}
