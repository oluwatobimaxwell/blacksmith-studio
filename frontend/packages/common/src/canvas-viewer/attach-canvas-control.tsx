import { useState } from 'react'
import { Flex } from '@chakra-ui/react'
import { FolderInput } from 'lucide-react'
import {
  Button,
  IconButton,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  SegmentedControl,
  SelectField,
  Text,
  useToast,
} from '@blacksmith/ui-kit'
import { useAttachCanvas } from '../queries/ai'
import { useLiveSprintsList, useLiveTasksList } from '../live'
import { useCurrentProject } from '../hooks'

interface AttachCanvasControlProps {
  canvasId: string
  title: string
}

type Target = 'sprint' | 'task'

/**
 * Filing a view against the work it is about, from the view itself.
 *
 * Offered here and nowhere else. The reader decides a drawing is worth
 * keeping while they are looking at it, not while scrolling past a
 * thumbnail — and a second control on the bubble would be two ways to
 * do one thing.
 *
 * A task is chosen through its sprint rather than from a flat list of
 * every task in the project: tasks are only ever named inside a sprint,
 * and the two-step is how the rest of the product asks for one.
 */
export function AttachCanvasControl({ canvasId, title }: AttachCanvasControlProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <IconButton
        aria-label="File this view"
        variant="subtle"
        size="sm"
        icon={<FolderInput size={16} />}
        onClick={() => setIsOpen(true)}
        flexShrink={0}
      />
      {isOpen && <AttachCanvasModal canvasId={canvasId} title={title} onClose={() => setIsOpen(false)} />}
    </>
  )
}

function AttachCanvasModal({ canvasId, title, onClose }: AttachCanvasControlProps & { onClose: () => void }) {
  const { projectId } = useCurrentProject()
  const toast = useToast()
  const [target, setTarget] = useState<Target>('sprint')
  const [sprintId, setSprintId] = useState('')
  const [taskId, setTaskId] = useState('')

  const sprints = useLiveSprintsList({ projectId })
  // Only asked for once a sprint is chosen — the hook is disabled
  // without one, so opening the modal costs a single request.
  const tasks = useLiveTasksList({ projectId, sprintId: sprintId || undefined })
  const attach = useAttachCanvas()

  const chosen = target === 'sprint' ? sprintId : taskId
  const canSubmit = !!chosen && !attach.isPending

  const submit = () => {
    attach.mutate(
      {
        canvasId,
        ...(target === 'sprint' ? { sprintId } : { taskId }),
      },
      {
        onSuccess: () => {
          toast({ intent: 'success', title: `“${title}” filed` })
          onClose()
        },
        onError: (error) => toast({ intent: 'danger', title: error.message }),
      },
    )
  }

  return (
    <Modal isOpen onClose={onClose} size="md">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>File this view</ModalHeader>
        <ModalBody>
          <Flex direction="column" gap="md">
            <Text variant="muted" fontSize="sm">
              It stays in the conversation either way — filing it just makes it findable from the work.
            </Text>
            <SegmentedControl
              options={[
                { value: 'sprint', label: 'A sprint' },
                { value: 'task', label: 'A task' },
              ]}
              value={target}
              onChange={(next) => setTarget(next as Target)}
              size="sm"
              ariaLabel="Where to file the view"
            />
            <SelectField
              label="Sprint"
              value={sprintId}
              onChange={(event) => {
                setSprintId(event.target.value)
                setTaskId('')
              }}
              placeholder="Choose a sprint"
            >
              {(sprints.data?.results ?? []).map((sprint) => (
                <option key={sprint.id} value={sprint.id}>
                  {sprint.code} · {sprint.name}
                </option>
              ))}
            </SelectField>
            {target === 'task' && (
              <SelectField
                label="Task"
                value={taskId}
                onChange={(event) => setTaskId(event.target.value)}
                placeholder={sprintId ? 'Choose a task' : 'Choose a sprint first'}
                isDisabled={!sprintId}
              >
                {(tasks.data?.results ?? []).map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
              </SelectField>
            )}
          </Flex>
        </ModalBody>
        <ModalFooter>
          <Button variant="subtle" onClick={onClose} mr="sm">
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} isDisabled={!canSubmit} isLoading={attach.isPending}>
            File it
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
