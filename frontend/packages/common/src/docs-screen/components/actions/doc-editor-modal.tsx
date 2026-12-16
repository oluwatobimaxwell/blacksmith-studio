import { useEffect, useState, type KeyboardEvent } from 'react'
import { Box, Flex, HStack } from '@chakra-ui/react'
import { Button, Divider, Input, ModalShell, Select, Text, Textarea, useToast } from '@blacksmith/ui-kit'
import {
  ProjectDocumentKindEnum,
  parseApiError,
  type ProjectDocument,
  type ProjectDocumentKindEnum as DocKind,
} from '@blacksmith/api'
import { useCreateProjectDoc, useUpdateProjectDoc } from '../../../queries/project-docs'
import { useDocWords, type DocWords } from '../../words'

interface DocEditorModalProps {
  isOpen: boolean
  onClose: () => void
  /** Create mode needs the project; edit mode reads it off the doc. */
  projectId: string
  /** Present → edit that doc; absent → create a new one. */
  doc?: ProjectDocument
  /** Fired with the doc id after a successful save. */
  onSaved?: (docId: string) => void
}

interface Draft {
  title: string
  summary: string
  body: string
}

const EMPTY: Draft = { title: '', summary: '', body: '' }

/**
 * The full-height document editor — a big modal in the same mould as
 * the settings modal (`size="6xl"`, ~80vh) so long markdown bodies get
 * room to breathe. One component, two modes: create (kind is
 * selectable) and edit (kind is fixed). Title and summary read as an
 * editorial masthead; the body fills the rest as a single writing
 * surface. ⌘/Ctrl+Enter saves.
 */
export function DocEditorModal({ isOpen, onClose, projectId, doc, onSaved }: DocEditorModalProps) {
  const toast = useToast()
  const words = useDocWords()
  const create = useCreateProjectDoc()
  const update = useUpdateProjectDoc()
  const isEdit = !!doc
  const isSaving = create.isPending || update.isPending

  const [kind, setKind] = useState<DocKind>(ProjectDocumentKindEnum.OTHER)
  const [draft, setDraft] = useState<Draft>(EMPTY)

  useEffect(() => {
    if (!isOpen) return
    if (doc) {
      setKind(doc.kind)
      setDraft({
        title: doc.title,
        summary: doc.summary ?? '',
        body: doc.body ?? '',
      })
    } else {
      setKind(ProjectDocumentKindEnum.OTHER)
      setDraft(EMPTY)
    }
  }, [isOpen, doc])

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }))
  const canSave = draft.title.trim().length > 0 && !isSaving

  const handleSave = () => {
    if (!canSave) return
    if (isEdit && doc) {
      update.mutate(
        {
          docId: doc.id,
          title: draft.title.trim(),
          summary: draft.summary.trim(),
          body: draft.body,
        },
        {
          onSuccess: () => {
            toast({ intent: 'success', title: `${words.Document} saved` })
            onClose()
            onSaved?.(doc.id)
          },
          onError: (err) => notifyError(toast, err, words),
        },
      )
      return
    }
    create.mutate(
      {
        projectId,
        kind,
        title: draft.title.trim(),
        summary: draft.summary.trim(),
        body: draft.body,
      },
      {
        onSuccess: (created) => {
          toast({ intent: 'success', title: `${words.Document} created` })
          onClose()
          onSaved?.(created.id)
        },
        onError: (err) => notifyError(toast, err, words),
      },
    )
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleSave()
  }

  return (
    <ModalShell isOpen={isOpen} onClose={onClose} maxW="960px" height="82vh">
      <Flex direction="column" h="full" onKeyDown={handleKeyDown}>
        {/* Masthead — kind + title + summary */}
        <Box px={{ base: 'lg', md: 'xl' }} pt="xl" pb="md">
          <HStack spacing="sm" mb="md" pr="xl">
            <Text as="span" variant="eyebrow" fontSize="11px" color="ink.faint">
              {isEdit ? 'Editing' : `New ${words.document}`}
            </Text>
            <MetaDot />
            {isEdit ? (
              <Text
                as="span"
                fontFamily="mono"
                fontSize="11px"
                fontWeight={600}
                textTransform="uppercase"
                letterSpacing="0.1em"
                color="accent.text"
              >
                {doc?.kind_display}
              </Text>
            ) : (
              <Select
                value={kind}
                onChange={(e) => setKind(e.target.value as DocKind)}
                isDisabled={isSaving}
                size="sm"
                variant="filled"
                w="auto"
                maxW="240px"
                borderRadius="md"
              >
                {KIND_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            )}
          </HStack>

          <Input
            value={draft.title}
            onChange={(e) => patch({ title: e.target.value })}
            isDisabled={isSaving}
            variant="unstyled"
            placeholder={`Untitled ${words.document}`}
            fontSize={{ base: '22px', md: '26px' }}
            fontWeight={700}
            letterSpacing="-0.02em"
            lineHeight="1.2"
            color="ink"
            _placeholder={{ color: 'ink.faint' }}
            autoFocus
          />
          <Input
            value={draft.summary}
            onChange={(e) => patch({ summary: e.target.value })}
            isDisabled={isSaving}
            variant="unstyled"
            placeholder={`Add a one-line summary (shown on the ${words.docs} list)…`}
            fontSize="14px"
            color="ink.muted"
            mt="xs"
            maxLength={280}
            _placeholder={{ color: 'ink.faint' }}
          />
        </Box>

        <Divider borderColor="border.subtle" />

        {/* Body — the writing surface fills the remaining height */}
        <Box flex={1} minH={0} px={{ base: 'lg', md: 'xl' }} py="lg">
          <Textarea
            value={draft.body}
            onChange={(e) => patch({ body: e.target.value })}
            isDisabled={isSaving}
            variant="unstyled"
            placeholder={'## Overview\n\nWrite the details here. Markdown is supported.'}
            h="full"
            resize="none"
            fontSize="15px"
            lineHeight="1.7"
            color="ink"
            _placeholder={{ color: 'ink.faint' }}
          />
        </Box>

        <Divider borderColor="border.subtle" />

        <Flex align="center" justify="space-between" gap="md" px={{ base: 'lg', md: 'xl' }} py="md">
          <Text fontSize="11px" color="ink.faint" fontFamily="mono">
            Markdown supported · ⌘↵ to save
          </Text>
          <HStack spacing="xs">
            <Button variant="subtle" size="sm" onClick={onClose} isDisabled={isSaving}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave} isLoading={isSaving} isDisabled={!canSave}>
              {isEdit ? 'Save changes' : `Create ${words.document}`}
            </Button>
          </HStack>
        </Flex>
      </Flex>
    </ModalShell>
  )
}

function MetaDot() {
  return <Box as="span" w="3px" h="3px" borderRadius="full" bg="border" flexShrink={0} />
}

function notifyError(toast: ReturnType<typeof useToast>, err: unknown, words: DocWords) {
  toast({
    intent: 'danger',
    title: `Couldn't save ${words.document}`,
    description: parseApiError(err).message,
  })
}

// Free-form "Other" leads (the common user case); canonical slots
// follow. `growth_review` is ceremony-generated, not hand-authored.
const KIND_OPTIONS: Array<{ value: DocKind; label: string }> = [
  { value: ProjectDocumentKindEnum.OTHER, label: 'Other' },
  { value: ProjectDocumentKindEnum.EXECUTIVE_SUMMARY, label: 'Executive summary' },
  { value: ProjectDocumentKindEnum.GOALS, label: 'Goals & objectives' },
  { value: ProjectDocumentKindEnum.PROJECT_PLAN, label: 'Project plan' },
  { value: ProjectDocumentKindEnum.REQUIREMENTS, label: 'Requirements' },
  { value: ProjectDocumentKindEnum.FEATURES, label: 'Features' },
  { value: ProjectDocumentKindEnum.JOURNEY, label: 'Journey & milestones' },
  { value: ProjectDocumentKindEnum.PRODUCT_INFO, label: 'Product info' },
]
