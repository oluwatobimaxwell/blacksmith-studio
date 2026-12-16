import { Compass } from 'lucide-react'
import {
  IconButton,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Text,
  Tooltip,
  useDisclosure,
} from '@blacksmith/ui-kit'
import type { Agent } from '@blacksmith/api'
import { useProjectArc } from '@/api/hooks/projects'

interface RoadmapButtonProps {
  projectId: string
  manager: Agent | null
}

/**
 * The road ahead, one click off the facts it belongs to.
 *
 * On the v1 home this is a panel: an eyebrow, a heading and a
 * paragraph of the EM's long-view projection, holding a block of the
 * dashboard every day. It is worth keeping and it is not worth that.
 * Nobody reads it twice, and it sat between the reader and the things
 * they came for.
 *
 * So it moves behind an icon at the end of the meta row, beside the
 * archetype and the focus and the start date. That row is already the
 * page's answer to "what kind of project is this?", and the arc is the
 * long version of the same question.
 *
 * Nothing renders until an arc exists. The narrative is written by a
 * background job after the plan is accepted, so its absence is "not
 * yet" rather than a failure, and an icon that opens an empty modal
 * would be worse than no icon.
 */
export function RoadmapButton({ projectId, manager }: RoadmapButtonProps) {
  const { data: arc } = useProjectArc(projectId)
  const { isOpen, onOpen, onClose } = useDisclosure()

  if (!arc?.narrative) return null

  const emFirstName = manager?.name?.split(' ')[0] ?? 'your EM'

  return (
    <>
      <Tooltip label="The road ahead">
        <IconButton
          aria-label="The road ahead"
          icon={<Compass size={15} aria-hidden />}
          variant="ghost"
          size="sm"
          onClick={onOpen}
        />
      </Tooltip>

      <Modal isOpen={isOpen} onClose={onClose} size="lg">
        <ModalOverlay />
        <ModalContent>
          <ModalCloseButton />
          <ModalHeader>
            <Text variant="eyebrow" color="ink.faint" mb="xs">
              The road ahead
            </Text>
            How {emFirstName} sees your arc
          </ModalHeader>
          <ModalBody pb="lg">
            {/* Whole, not the four-line preview the panel showed. The
                reason to truncate it was the space it took on the
                page, and in here there is no page to protect. */}
            <Text variant="prose" whiteSpace="pre-wrap">
              {arc.narrative}
            </Text>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  )
}
