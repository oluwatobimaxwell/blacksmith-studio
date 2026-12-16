/** Where a board's pictures come from: a link to each by its upload, and putting a new file in the bucket, which
 *  answers with its upload's id. Without `upload`, pictures can be shown but not added. */
export interface BoardFiles {
  links: Readonly<Record<string, string>>
  upload?: (file: File) => Promise<string>
}

export const NO_FILES: BoardFiles = { links: {} }
