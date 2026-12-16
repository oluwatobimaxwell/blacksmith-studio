import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Flex,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
  useToast,
} from '@blacksmith/ui-kit'
import { RepoPicker, type GithubRepo } from '@blacksmith/common'
import { GithubConnectPrompt, GithubReconnectPrompt } from '@/shared/components/repo-select'
import { githubConnectionStatusRetrieveQueryKey, projectsRetrieveQueryKey } from '@blacksmith/api'
import { useUpdateProject } from '@/api/hooks/projects'
import { BRAND_NAME } from '@/shared/brand'

interface LinkRepoModalProps {
  projectId: string
  currentRepoFullName: string
  isOpen: boolean
  onClose: () => void
}

export function LinkRepoModal({ projectId, currentRepoFullName, isOpen, onClose }: LinkRepoModalProps) {
  const queryClient = useQueryClient()
  const update = useUpdateProject()
  const toast = useToast()
  const [picked, setPicked] = useState<GithubRepo | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleClose = () => {
    if (update.isPending) return
    setPicked(null)
    setErrorMessage(null)
    onClose()
  }

  const handleConfirm = () => {
    if (!picked) return
    setErrorMessage(null)
    update.mutate(
      {
        path: { id: projectId },
        body: {
          setup_path: 'existing',
          repo_full_name: picked.full_name,
        } as never,
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: projectsRetrieveQueryKey({ path: { id: projectId } }),
          })
          queryClient.invalidateQueries({
            queryKey: githubConnectionStatusRetrieveQueryKey({
              query: { project_id: projectId },
            }),
          })
          toast({
            intent: 'success',
            title: 'Repo linked',
            description: `${picked.full_name} is now wired to this project.`,
          })
          setPicked(null)
          onClose()
        },
        onError: (err) => {
          setErrorMessage(err instanceof Error ? err.message : 'Could not link this repo.')
        },
      },
    )
  }

  const selected = picked?.full_name ?? currentRepoFullName

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="lg" isCentered scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader pb="0">Link a GitHub repo</ModalHeader>
        <ModalCloseButton />
        <ModalBody pt="md">
          <Flex direction="column" gap="md">
            <Text fontSize="13px" color="ink.muted" lineHeight="1.55">
              Pick the repo {BRAND_NAME} should work in. We&apos;ll wire it up and then you can install the reviewer App
              on the next step.
            </Text>
            {errorMessage && (
              <Alert intent="danger" title="Could not link this repo">
                {errorMessage}
              </Alert>
            )}
            <RepoPicker
              selectedRepoFullName={selected}
              onSelect={(repo) => setPicked(repo)}
              notConnectedSlot={<GithubConnectPrompt />}
              errorSlot={<GithubReconnectPrompt />}
            />
          </Flex>
        </ModalBody>
        <ModalFooter>
          <Flex gap="sm" justify="flex-end" w="full">
            <Button variant="subtle" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              isDisabled={!picked || picked.full_name === currentRepoFullName}
              isLoading={update.isPending}
              loadingText="Linking…"
              onClick={handleConfirm}
            >
              Link repo
            </Button>
          </Flex>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
