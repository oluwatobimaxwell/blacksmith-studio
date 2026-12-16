import { useEffect, useMemo, useState } from 'react'
import type { ProjectBranch, Task } from '@blacksmith/api'
import { useCreateTaskBranch, useLinkTaskGithub } from '@/api/hooks/tasks'
import { useProjectBranches } from '@/api/hooks/projects'
import { BRANCH_PREFIXES, suggestBranchName, type BranchPrefix } from '../../../utils'

interface UseBranchFormArgs {
  task: Task
  projectId?: string
  isOpen: boolean
  isGithubConnected: boolean
  onClose: () => void
  onCreated?: (info: { wasExisting: boolean; sourceBranch: string }) => void
  onLinked?: () => void
}

const BRANCH_REGEX = /^[A-Za-z0-9._/\-]+$/
const KNOWN_PREFIXES = BRANCH_PREFIXES.filter((p) => p !== 'none')

function swapPrefix(value: string, nextPrefix: BranchPrefix): string {
  let core = value
  for (const p of KNOWN_PREFIXES) {
    if (core.toLowerCase().startsWith(`${p}/`)) {
      core = core.slice(p.length + 1)
      break
    }
  }
  return nextPrefix === 'none' ? core : `${nextPrefix}/${core}`
}

export interface UseBranchFormResult {
  value: string
  setValue: (next: string) => void
  prefix: BranchPrefix
  setPrefix: (next: BranchPrefix) => void
  error: string | null
  isCreating: boolean
  isLinking: boolean
  createOnGithub: () => void
  justLink: () => void
  fromBranch: string
  setFromBranch: (next: string) => void
  branches: ProjectBranch[]
  isBranchesLoading: boolean
}

export function useBranchForm({
  task,
  projectId,
  isOpen,
  isGithubConnected,
  onClose,
  onCreated,
  onLinked,
}: UseBranchFormArgs): UseBranchFormResult {
  const create = useCreateTaskBranch()
  const link = useLinkTaskGithub()
  const branchesQuery = useProjectBranches(isOpen && isGithubConnected ? projectId : undefined)
  const branches = branchesQuery.data ?? []

  const initial = useMemo(
    () =>
      task.github_branch ||
      suggestBranchName({
        code: task.code,
        title: task.title,
        prefix: 'feat',
      }),
    [task.code, task.title, task.github_branch],
  )

  const [value, setValueState] = useState<string>(initial)
  const [prefix, setPrefixState] = useState<BranchPrefix>('feat')
  const [fromBranch, setFromBranch] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    setValueState(initial)
    setPrefixState('feat')
    setError(null)
  }, [isOpen, initial])

  useEffect(() => {
    if (!isOpen) return
    const first = branches[0]
    if (!first) return
    setFromBranch((cur) => {
      if (cur && branches.some((b) => b.name === cur)) return cur
      const fallback = branches.find((b) => b.is_default) ?? first
      return fallback.name
    })
  }, [isOpen, branches])

  const setValue = (next: string) => {
    setValueState(next)
    if (error) setError(null)
  }

  const setPrefix = (next: BranchPrefix) => {
    setPrefixState(next)
    setValueState((cur) => swapPrefix(cur, next))
  }

  const validate = (raw: string): string | null => {
    const trimmed = raw.trim()
    if (!trimmed) return 'Branch name is required.'
    if (!BRANCH_REGEX.test(trimmed)) {
      return 'Use letters, digits, dots, slashes, dashes, or underscores.'
    }
    if (trimmed.startsWith('/')) return "Branch can't start with a slash."
    if (trimmed.endsWith('/')) return "Branch can't end with a slash."
    if (trimmed.includes('..')) return "Branch can't contain `..`."
    return null
  }

  const createOnGithub = () => {
    if (!isGithubConnected) return
    const trimmed = value.trim()
    const err = validate(trimmed)
    if (err) return setError(err)
    create.mutate(
      { taskId: task.id, branch: trimmed, fromBranch },
      {
        onSuccess: (data) => {
          onCreated?.({
            wasExisting: data.was_existing,
            sourceBranch: data.source_branch,
          })
          onClose()
        },
        onError: (err2) => setError(err2.message),
      },
    )
  }

  const justLink = () => {
    const trimmed = value.trim()
    const err = validate(trimmed)
    if (err) return setError(err)
    link.mutate(
      {
        taskId: task.id,
        githubBranch: trimmed,
        githubPrUrl: task.github_pr_url,
      },
      {
        onSuccess: () => {
          onLinked?.()
          onClose()
        },
        onError: (err2) => setError(err2.message),
      },
    )
  }

  return {
    value,
    setValue,
    prefix,
    setPrefix,
    error,
    isCreating: create.isPending,
    isLinking: link.isPending,
    createOnGithub,
    justLink,
    fromBranch,
    setFromBranch,
    branches,
    isBranchesLoading: branchesQuery.isLoading,
  }
}
