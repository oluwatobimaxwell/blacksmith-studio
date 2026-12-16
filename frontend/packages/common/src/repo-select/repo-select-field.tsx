import { Box } from '@chakra-ui/react'
import {
  Divider,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalOverlay,
  Skeleton,
  useDisclosure,
} from '@blacksmith/ui-kit'
import { RepoPicker, useGithubConnection, type GithubRepo } from '@blacksmith/common'
import { SpotlightHeader } from '../choice-modal'
import { CreateRepoPanel } from './create-repo-panel'
import { GithubConnectPrompt, GithubReconnectPrompt } from './github-connect-prompt'
import { RepoTrigger } from './repo-trigger'

interface RepoSelectFieldProps {
  /** Repo `full_name`, or empty when nothing is picked yet. */
  selectedRepoFullName: string
  onSelectRepo: (repo: GithubRepo) => void
  /** Whether the picker offers to make a new repo under the list. */
  canCreateRepo?: boolean
  /** Marks the repos already linked to a project in this workspace, and stops them being picked. */
  workspaceId?: string
}

/**
 * Changing the repository a project points at: the row that shows the
 * answer, and the dialog that asks for it.
 *
 * It used to open a six-step wizard that also offered a product to
 * build and an empty repository to scaffold. Those belong to creating
 * a project, which is its own flow now and asks them on screens of
 * its own. What is left here is the one question a project that
 * already exists can still answer: which repository.
 */
export function RepoSelectField({
  selectedRepoFullName,
  onSelectRepo,
  canCreateRepo = true,
  workspaceId,
}: RepoSelectFieldProps) {
  const picker = useDisclosure()
  const connection = useGithubConnection()

  const select = (repo: GithubRepo) => {
    onSelectRepo(repo)
    picker.onClose()
  }

  return (
    <>
      <RepoTrigger
        selectionLabel={selectedRepoFullName}
        onClick={picker.onOpen}
        emptyTitle="Choose a repository"
        emptyHint="One of the repos on your GitHub account."
      />

      <Modal isOpen={picker.isOpen} onClose={picker.onClose} size="lg" isCentered scrollBehavior="inside">
        <ModalOverlay />
        <ModalContent overflow="hidden" borderRadius="xl">
          <ModalCloseButton color="slate.300" _hover={{ color: 'white' }} />

          <SpotlightHeader
            eyebrow="Repository"
            title="Pick a repository"
            hint="The one we plan sprints against and open pull requests on."
          />

          <ModalBody p={0} maxH="min(420px, 52vh)">
            <Box px="xl" pt="lg" pb="xl">
              {connection.isLoading ? (
                <Skeleton height="96px" borderRadius="lg" />
              ) : !connection.data ? (
                <GithubConnectPrompt />
              ) : (
                <RepoPicker
                  workspaceId={workspaceId}
                  selectedRepoFullName={selectedRepoFullName}
                  onSelect={select}
                  errorSlot={<GithubReconnectPrompt />}
                  footerSlot={
                    canCreateRepo && (
                      <>
                        <Divider />
                        <CreateRepoPanel onCreated={select} />
                      </>
                    )
                  }
                />
              )}
            </Box>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  )
}
