import type { PathReference } from './code-references'

/** A file or folder the picker lists, as the reference it adds to the message. */
export function pickedPath(folder: string, name: string, isFolder: boolean): PathReference {
  return { kind: 'path', path: folder ? `${folder}/${name}` : name, isFolder }
}
