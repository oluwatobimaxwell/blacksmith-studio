import { Users } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { DrawerPanel, EmptyState, Text } from '@blacksmith/ui-kit'
import type { TaskHref } from '@blacksmith/common/review-drawer'
import type { WorkSet } from './work-set'
import { RunSection } from './run-section'
import { ReviewSection } from './review-section'

interface Props {
  isOpen: boolean
  onClose: () => void
  work: WorkSet
  projectId: string
  repoFullName?: string | null
  /** Where a review's ticket opens. */
  taskHref: TaskHref
}

/**
 * Who is working right now, and the way through to each of them.
 *
 * The bar it opens from has room for one sentence. With the agent on
 * three tickets at once it can name one and leave the other two
 * unreachable. Every run is a row here, and every row is the way
 * into the work area where that run is shown as it happens. Reviews
 * are listed with them, each with the way to stop it.
 */
export function RunDrawer({ isOpen, onClose, work, projectId, repoFullName, taskHref }: Props) {
  const { runs, reviews } = work

  return (
    <DrawerPanel isOpen={isOpen} onClose={onClose} placement="right" size="sm" eyebrow="In progress" title={work.title}>
      {work.isEmpty ? (
        <EmptyState
          icon={<Users size={20} aria-hidden />}
          title="Nobody is working right now"
          description="When the agent picks up a ticket or a review, it shows here."
        />
      ) : (
        <Flex direction="column" gap="lg">
          <Text fontSize="12.5px" color="ink.muted">
            Open one to watch the work as it happens.
          </Text>
          <RunSection title="Working now" runs={runs.running} onNavigate={onClose} />
          <ReviewSection reviews={reviews.rows} projectId={projectId} repoFullName={repoFullName} taskHref={taskHref} />
          <RunSection title="Up next" runs={runs.queued} onNavigate={onClose} />
        </Flex>
      )}
    </DrawerPanel>
  )
}
