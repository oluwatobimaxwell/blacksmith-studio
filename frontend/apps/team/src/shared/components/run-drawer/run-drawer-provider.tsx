import type { ReactNode } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'
import { ReviewDrawerProvider, type TaskHref } from '@blacksmith/common/review-drawer'
import { WorkScope } from './work-scope'

interface Props {
  projectId: string
  /** Where a ticket opens from a review's row. */
  taskHref: TaskHref
  children: ReactNode
}

/**
 * The in-progress drawer, mounted once for the project and openable
 * from anywhere inside it.
 *
 * Owned here rather than by the bar that opens it, for the reason the
 * review drawer learned: a bar has early returns, and a drawer whose
 * existence depends on them is a surface something else can offer and
 * then fail to produce.
 *
 * Reviews are work too, so this one drawer lists them beside the
 * tickets. The review provider sits inside it and hands its "open" to
 * this drawer, which is how the reviewer's comment on a ticket lands
 * on the same list the strip opens.
 */
export function RunDrawerProvider({ projectId, taskHref, children }: Props) {
  const drawer = useDisclosure()

  return (
    <ReviewDrawerProvider projectId={projectId} taskHref={taskHref} host={drawer}>
      <WorkScope
        projectId={projectId}
        taskHref={taskHref}
        isOpen={drawer.isOpen}
        onOpen={drawer.onOpen}
        onClose={drawer.onClose}
      >
        {children}
      </WorkScope>
    </ReviewDrawerProvider>
  )
}
