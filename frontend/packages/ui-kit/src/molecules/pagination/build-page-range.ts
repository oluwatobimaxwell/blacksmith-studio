export type PageItem = number | 'ellipsis-left' | 'ellipsis-right'

/**
 * Which page numbers to show: the first, the last, the current one
 * with a sibling either side, and an ellipsis wherever a run was cut
 * out. The number of slots never changes, so the control does not
 * resize as the reader walks through it.
 */
export function buildPageRange(currentPage: number, totalPages: number, siblingCount: number): PageItem[] {
  // first + last + current + 2 siblings + 2 ellipses
  const totalSlots = siblingCount * 2 + 5

  if (totalPages <= totalSlots) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const showLeftDots = currentPage > siblingCount + 3
  const showRightDots = currentPage < totalPages - siblingCount - 2

  if (!showLeftDots && showRightDots) {
    const leftCount = 3 + siblingCount * 2
    const left: PageItem[] = Array.from({ length: leftCount }, (_, i) => i + 1)
    return [...left, 'ellipsis-right', totalPages]
  }

  if (showLeftDots && !showRightDots) {
    const rightCount = 3 + siblingCount * 2
    const right: PageItem[] = Array.from({ length: rightCount }, (_, i) => totalPages - rightCount + 1 + i)
    return [1, 'ellipsis-left', ...right]
  }

  const middle: PageItem[] = Array.from({ length: siblingCount * 2 + 1 }, (_, i) => currentPage - siblingCount + i)
  return [1, 'ellipsis-left', ...middle, 'ellipsis-right', totalPages]
}
