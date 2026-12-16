/** What an app calls the project's docs in its copy: the main app says doc and document, Blacksmith Studio says
 *  artifact. */
export interface DocWords {
  /** One, in a sentence: "doc". */
  doc: string
  /** One with its article: "a doc". */
  aDoc: string
  /** Several, in a sentence: "docs". */
  docs: string
  /** Their area's name, as the rail and the breadcrumb say it: "Docs". */
  Docs: string
  /** One, said in full where a sentence is formal: "document". */
  document: string
  /** Opening a sentence or a title: "Document". */
  Document: string
  /** The list's page heading: "Project documentation". */
  heading: string
}

export const DOC_WORDS: DocWords = {
  doc: 'doc',
  aDoc: 'a doc',
  docs: 'docs',
  Docs: 'Docs',
  document: 'document',
  Document: 'Document',
  heading: 'Project documentation',
}

export const ARTIFACT_WORDS: DocWords = {
  doc: 'artifact',
  aDoc: 'an artifact',
  docs: 'artifacts',
  Docs: 'Artifacts',
  document: 'artifact',
  Document: 'Artifact',
  heading: 'Project artifacts',
}
