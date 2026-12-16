import { setDragChipImage } from './drag-chip-image'

/** The type a code tree puts a dragged path under, for a drop target to look for. */
export const CODE_PATH_MIME = 'application/x-blacksmith-code-path'

/** A file or folder dragged out of a code tree. */
export interface DraggedCodePath {
  path: string
  isFolder: boolean
}

/** Puts a path on a drag, as itself for a drop target that knows it and as plain text for one that does not. */
export function startCodePathDrag(dataTransfer: DataTransfer, dragged: DraggedCodePath) {
  dataTransfer.effectAllowed = 'copy'
  dataTransfer.setData(CODE_PATH_MIME, JSON.stringify(dragged))
  dataTransfer.setData('text/plain', dragged.path)
  const name = dragged.path.split('/').pop() ?? dragged.path
  setDragChipImage(dataTransfer, dragged.isFolder ? `${name}/` : name)
}

/** Whether a drag carries a path from a code tree. Only the types can be read until the drop. */
export const carriesCodePath = (types: readonly string[]) => types.includes(CODE_PATH_MIME)

/** The path a drop carries, or null when it carries none. */
export function readCodePathDrag(dataTransfer: DataTransfer): DraggedCodePath | null {
  const raw = dataTransfer.getData(CODE_PATH_MIME)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<DraggedCodePath>
    return typeof parsed.path === 'string' ? { path: parsed.path, isFolder: !!parsed.isFolder } : null
  } catch {
    return null
  }
}
