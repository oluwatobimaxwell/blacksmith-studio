import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { Button } from '@blacksmith/ui-kit'
import type { GithubRepo } from '@blacksmith/common'
import { CreateRepoForm } from './create-repo-form'

interface CreateRepoPanelProps {
  onCreated: (repo: GithubRepo) => void
}

/**
 * "I don't have one yet", under the list of the ones they do.
 *
 * The blocker this whole step exists around: without a repository
 * there is nothing to work in, and the answer used to be to leave,
 * make one on GitHub, and come back.
 *
 * Folded until asked for, because most people opening a list of their
 * repositories are going to pick one. The wizard's own "start from a
 * blank repo" route opens the same form unfolded — there, making one
 * is the whole step.
 */
export function CreateRepoPanel({ onCreated }: CreateRepoPanelProps) {
  const [isOpen, setOpen] = useState(false)

  if (!isOpen) {
    return (
      <Flex>
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Plus size={14} aria-hidden />}
          onClick={() => setOpen(true)}
          color="ink.muted"
          _hover={{ color: 'ink' }}
        >
          Create a new repository
        </Button>
      </Flex>
    )
  }

  return <CreateRepoForm onCreated={onCreated} onCancel={() => setOpen(false)} />
}
