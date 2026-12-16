import { DocumentFormatEnum, type ProjectDocument } from '@blacksmith/api'

/** Whether an artifact is an uploaded file, kept as it was uploaded. Not every artifact with a file is one: a page
 *  keeps its HTML as a file too. A record from before artifacts had types is one when it has a file. */
export function isUploadedFile(doc: Pick<ProjectDocument, 'format' | 'file_url'>): boolean {
  return doc.format ? doc.format === DocumentFormatEnum.FILE : Boolean(doc.file_url)
}
