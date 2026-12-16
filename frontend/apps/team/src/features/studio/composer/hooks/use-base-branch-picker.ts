import { useState } from 'react'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useSetBaseBranch } from '@/api/hooks/project-sessions'
import { useProjectBranches } from '@/api/hooks/projects'
import type { StudioBranch } from '../../utils/studio-branch'
import { branchesMatching } from '../utils/branches-matching'

/** Choosing the branch a chat's work starts from, before its first push: the repository's branches, searched, the one
 *  chosen (the default until another is), and choosing one. Nothing to choose in a ticket's chat, or once the chat has
 *  pushed. */
export function useBaseBranchPicker(projectId: string, work: StudioBranch) {
  const menu = useDisclosure()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const canPick = work.target.kind === 'session' && !work.branch && !work.hasPr
  const { data, isLoading } = useProjectBranches(canPick ? projectId : undefined)
  const setting = useSetBaseBranch(work.target.kind === 'session' ? work.target.sessionId : '')
  const branches = data ?? []
  const defaultName = branches.find((branch) => branch.is_default)?.name ?? ''
  return {
    ...menu,
    onClose: () => {
      setQuery('')
      menu.onClose()
    },
    canPick,
    query,
    setQuery,
    isLoading,
    branches: branchesMatching(branches, query),
    /** The branch the chat starts from: the one chosen, or the default. */
    current: work.base || defaultName,
    isChoosing: setting.isPending,
    /** The default is kept as no choice, so it follows the repository if its default changes. */
    choose: (name: string) =>
      setting.choose(name === defaultName ? '' : name, {
        onSuccess: () => {
          setQuery('')
          menu.onClose()
        },
        onError: (error) =>
          toast({ intent: 'danger', title: 'Could not change the base branch', description: error.message }),
      }),
  }
}
