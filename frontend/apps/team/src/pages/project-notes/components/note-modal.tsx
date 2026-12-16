import { useEffect, useState } from 'react'
import { Box, Flex, HStack } from '@chakra-ui/react'
import { CheckCircle, Pencil, RotateCcw, Trash2 } from 'lucide-react'
import {
  Avatar,
  Button,
  ConfirmModal,
  Divider,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
  Textarea,
  useDisclosure,
} from '@blacksmith/ui-kit'
import type { Callbacks } from '@blacksmith/common/utils'
import type { ProjectNote } from '@/api/hooks/projects'
import { formatRelativeTime } from '@/shared/utils'
import { Kbd } from '@/shared/components/kbd'
import { IntentBadge } from './intent-badge'
import { IntentPicker, type NoteIntent } from './intent-picker'
import { useFailureToast } from '@blacksmith/common/hooks'

type Mode = 'add' | 'view' | 'edit'

interface NoteModalProps {
  isOpen: boolean
  onClose: () => void
  /** When set, the modal opens in `view` mode and operates on this
   *  note. When null/undefined, the modal opens in `add` mode. */
  note: ProjectNote | null
  isSaving: boolean
  isDeleting: boolean
  isResolving?: boolean
  onCreate: (input: { body: string; intent: NoteIntent }, callbacks: Callbacks<unknown>) => void
  onUpdate: (noteId: string, input: { body: string; intent: NoteIntent }, callbacks: Callbacks<unknown>) => void
  onDelete: (noteId: string, callbacks: Callbacks<unknown>) => void
  /** Manual resolve / reopen. Reopen fails when the server refuses (PR-driven closure): shown here as a toast. */
  onResolve?: (noteId: string, callbacks: Callbacks<unknown>) => void
  onReopen?: (noteId: string, callbacks: Callbacks<unknown>) => void
  /** Author-or-owner. When false, the view-mode Edit/Delete actions
   *  are hidden — writes are author-or-owner server-side. */
  canManage?: boolean
}

/**
 * One modal, three modes:
 *
 *   - `add` — empty form, Save on submit, close on success.
 *   - `view` — read-only display + Edit / Delete actions.
 *   - `edit` — pre-filled form, Save returns to view mode.
 *
 * Keeping all three in one component avoids the mount/unmount
 * flicker that comes with swapping modal components for what is
 * functionally the same surface.
 */
export function NoteModal({
  isOpen,
  onClose,
  note,
  isSaving,
  isDeleting,
  isResolving = false,
  onCreate,
  onUpdate,
  onDelete,
  onResolve,
  onReopen,
  canManage = true,
}: NoteModalProps) {
  const [mode, setMode] = useState<Mode>(note ? 'view' : 'add')
  const [body, setBody] = useState(note?.body ?? '')
  const [intent, setIntent] = useState<NoteIntent>((note?.intent ?? '') as NoteIntent)
  const confirmDelete = useDisclosure()
  const failed = useFailureToast()

  useEffect(() => {
    if (!isOpen) return
    setMode(note ? 'view' : 'add')
    setBody(note?.body ?? '')
    setIntent((note?.intent ?? '') as NoteIntent)
  }, [isOpen, note])

  const handleSubmit = () => {
    if (!body.trim()) return
    if (mode === 'add') {
      onCreate({ body: body.trim(), intent }, { onSuccess: onClose, onError: failed("Couldn't save the note") })
      return
    }
    if (mode === 'edit' && note) {
      onUpdate(
        note.id,
        { body: body.trim(), intent },
        { onSuccess: () => setMode('view'), onError: failed("Couldn't save the note") },
      )
    }
  }

  const handleDelete = () => {
    if (!note) return
    onDelete(note.id, {
      onSuccess: () => {
        confirmDelete.onClose()
        onClose()
      },
      onError: failed("Couldn't delete the note"),
    })
  }

  const isResolved = note?.state === 'addressed'
  // Only manual resolutions can be reopened — PR-driven closures leave
  // `addressed_pr_number` set, and the server refuses. Guarding here
  // keeps the affordance honest instead of showing a button that will
  // just error.
  const canReopen = isResolved && !note?.addressed_pr_number
  const showResolutionControl = !!note && !!onResolve && !!onReopen && (canReopen || !isResolved)

  const handleToggleResolved = () => {
    if (!note) return
    const toggle = isResolved ? onReopen : onResolve
    toggle?.(note.id, { onError: failed(isResolved ? "Couldn't reopen the note" : "Couldn't resolve the note") })
  }

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} size="lg" isCentered>
        <ModalOverlay />
        <ModalContent borderRadius="xl" overflow="hidden">
          <ModalHeader pb="sm" pt="lg" px="lg">
            <Flex direction="column" gap="xs">
              <Text fontSize="11px" color="ink.muted" letterSpacing="0.06em" textTransform="uppercase" fontWeight={600}>
                {eyebrowFor(mode)}
              </Text>
              <Text fontSize="lg" fontWeight={600} color="ink" lineHeight="1.3">
                {titleFor(mode)}
              </Text>
            </Flex>
          </ModalHeader>
          <ModalCloseButton top="md" right="md" />
          <Divider />
          <ModalBody py="lg" px="lg">
            {mode === 'view' && note ? (
              <ViewBody note={note} />
            ) : (
              <EditBody
                body={body}
                intent={intent}
                isSaving={isSaving}
                onBodyChange={setBody}
                onIntentChange={setIntent}
                onSubmit={handleSubmit}
              />
            )}
          </ModalBody>
          <Divider />
          <ModalFooter justifyContent="space-between" gap="sm" py="md" px="lg">
            <Flex align="center" minH="32px">
              {mode === 'view' && note && canManage ? (
                <Button
                  variant="subtle"
                  size="sm"
                  leftIcon={<Trash2 size={14} aria-hidden />}
                  onClick={confirmDelete.onOpen}
                  isLoading={isDeleting}
                >
                  Delete
                </Button>
              ) : (
                <KeyboardHint />
              )}
            </Flex>
            <Flex gap="xs" align="center">
              {mode === 'view' && note && (
                <>
                  <Button variant="subtle" size="sm" onClick={onClose}>
                    Close
                  </Button>
                  {showResolutionControl && (
                    <Button
                      variant={isResolved ? 'subtle' : 'soft'}
                      size="sm"
                      leftIcon={
                        isResolved ? <RotateCcw size={14} aria-hidden /> : <CheckCircle size={14} aria-hidden />
                      }
                      onClick={handleToggleResolved}
                      isLoading={isResolving}
                    >
                      {isResolved ? 'Reopen' : 'Mark resolved'}
                    </Button>
                  )}
                  {canManage && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Pencil size={14} aria-hidden />}
                      onClick={() => setMode('edit')}
                    >
                      Edit
                    </Button>
                  )}
                </>
              )}
              {mode !== 'view' && (
                <>
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={mode === 'edit' ? () => setMode('view') : onClose}
                    isDisabled={isSaving}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleSubmit}
                    isLoading={isSaving}
                    isDisabled={!body.trim()}
                  >
                    {mode === 'add' ? 'Save note' : 'Save changes'}
                  </Button>
                </>
              )}
            </Flex>
          </ModalFooter>
        </ModalContent>
      </Modal>
      <ConfirmModal
        isOpen={confirmDelete.isOpen}
        onClose={confirmDelete.onClose}
        onConfirm={handleDelete}
        isLoading={isDeleting}
        intent="danger"
        title="Delete this note?"
        description="The note will be removed for good. If it was already linked to a brief or task, that history is preserved separately."
        confirmLabel="Delete note"
      />
    </>
  )
}

function eyebrowFor(mode: Mode): string {
  if (mode === 'add') return 'Capture'
  if (mode === 'edit') return 'Revise'
  return 'Note'
}

function titleFor(mode: Mode): string {
  if (mode === 'add') return 'What did you notice?'
  if (mode === 'edit') return 'Edit note'
  return 'What you noticed'
}

function ViewBody({ note }: { note: ProjectNote }) {
  const intent = (note.intent ?? '') as NoteIntent
  const state = note.state ?? 'captured'
  const captured = formatRelativeTime(note.created_at)
  const taskCode = (note as { task_code?: string | null }).task_code
  const authorName = note.created_by?.name
  return (
    <Flex direction="column" gap="md">
      <Flex gap="sm" align="center" wrap="wrap">
        <HStack spacing="xs">
          <Avatar name={authorName || undefined} src={note.created_by?.avatar_url || undefined} size="2xs" />
          <Text fontSize="12px" color="ink" fontWeight={600}>
            {authorName || 'System'}
          </Text>
        </HStack>
        {intent && (
          <>
            <MetaDot />
            <IntentBadge intent={intent as never} />
          </>
        )}
        <MetaDot />
        <Text fontSize="12px" color="ink.muted" fontWeight={500}>
          {stateLabel(state)}
        </Text>
        {taskCode && (
          <>
            <MetaDot />
            <Text fontSize="12px" color="ink.muted">
              Linked to{' '}
              <Text as="span" color="ink" fontWeight={600}>
                {taskCode}
              </Text>
            </Text>
          </>
        )}
        {captured && (
          <>
            <MetaDot />
            <Text fontSize="12px" color="ink.muted">
              Captured {captured}
            </Text>
          </>
        )}
      </Flex>
      <Box bg="surface.subtle" borderRadius="md" borderWidth="1px" borderColor="border.subtle" px="md" py="md">
        <Text fontSize="14px" color="ink" lineHeight="1.7" whiteSpace="pre-wrap">
          {note.body}
        </Text>
      </Box>
    </Flex>
  )
}

function MetaDot() {
  return <Box w="3px" h="3px" borderRadius="full" bg="border" aria-hidden />
}

interface EditBodyProps {
  body: string
  intent: NoteIntent
  isSaving: boolean
  onBodyChange: (v: string) => void
  onIntentChange: (v: NoteIntent) => void
  onSubmit: () => void
}

function EditBody({ body, intent, isSaving, onBodyChange, onIntentChange, onSubmit }: EditBodyProps) {
  return (
    <Flex direction="column" gap="md">
      <Textarea
        autoFocus
        value={body}
        onChange={(e) => onBodyChange(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') onSubmit()
        }}
        placeholder="A bug you ran into, a refactor you'd like to do, a question worth asking…"
        rows={6}
        isDisabled={isSaving}
        resize="vertical"
        fontSize="14px"
        lineHeight="1.6"
      />
      <IntentPicker value={intent} onChange={onIntentChange} isDisabled={isSaving} />
    </Flex>
  )
}

function KeyboardHint() {
  return (
    <Flex align="center" gap="xs">
      <Kbd>⌘</Kbd>
      <Kbd>Enter</Kbd>
      <Text fontSize="11px" color="ink.muted">
        to save
      </Text>
    </Flex>
  )
}

function stateLabel(state: string): string {
  if (state === 'in_brief') return 'In brief'
  if (state === 'in_task') return 'Linked to task'
  if (state === 'addressed') return 'Resolved'
  return 'Captured'
}
