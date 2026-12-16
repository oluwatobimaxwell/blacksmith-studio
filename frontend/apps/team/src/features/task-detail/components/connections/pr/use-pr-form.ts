import { useEffect, useState } from 'react'
import type { ProjectBranch, Task } from '@blacksmith/api'
import { useCreateTaskPr, useLinkTaskGithub } from '@/api/hooks/tasks'
import { useProjectBranches } from '@/api/hooks/projects'

interface UsePrFormArgs {
  task: Task
  projectId?: string
  isOpen: boolean
  isGithubConnected: boolean
  onClose: () => void
  onCreated?: (info: { url: string; number: number; state: string }) => void
  onLinked?: () => void
}

const PR_URL_REGEX = /^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/\d+(?:[/?#].*)?$/

export type PrFormMode = 'create' | 'link'

export interface UsePrFormResult {
  mode: PrFormMode
  setMode: (next: PrFormMode) => void
  canCreate: boolean
  url: string
  setUrl: (next: string) => void
  title: string
  setTitle: (next: string) => void
  body: string
  setBody: (next: string) => void
  base: string
  setBase: (next: string) => void
  branches: ProjectBranch[]
  isBranchesLoading: boolean
  error: string | null
  isCreating: boolean
  isLinking: boolean
  createOnGithub: () => void
  justLink: () => void
}

export function usePrForm({
  task,
  projectId,
  isOpen,
  isGithubConnected,
  onClose,
  onCreated,
  onLinked,
}: UsePrFormArgs): UsePrFormResult {
  const create = useCreateTaskPr()
  const link = useLinkTaskGithub()
  const branchesQuery = useProjectBranches(isOpen && isGithubConnected ? projectId : undefined)
  const branches = branchesQuery.data ?? []

  const isEditing = !!task.github_pr_url
  const canCreate = isGithubConnected && !!task.github_branch && !isEditing
  const initialMode: PrFormMode = canCreate ? 'create' : 'link'

  const [mode, setModeState] = useState<PrFormMode>(initialMode)
  const [url, setUrl] = useState<string>(task.github_pr_url ?? '')
  const [title, setTitle] = useState<string>(task.title)
  const [body, setBody] = useState<string>('')
  const [base, setBase] = useState<string>('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    setModeState(initialMode)
    setUrl(task.github_pr_url ?? '')
    setTitle(task.title)
    setBody('')
    setError(null)
  }, [isOpen, initialMode, task.github_pr_url, task.title])

  const setMode = (next: PrFormMode) => {
    setModeState(next)
    setError(null)
  }

  useEffect(() => {
    if (!isOpen) return
    const first = branches[0]
    if (!first) return
    setBase((cur) => {
      if (cur && branches.some((b) => b.name === cur)) return cur
      const fallback = branches.find((b) => b.is_default) ?? first
      return fallback.name
    })
  }, [isOpen, branches])

  const justLink = () => {
    const trimmed = url.trim()
    if (!trimmed) return setError('Paste the pull-request URL.')
    if (!PR_URL_REGEX.test(trimmed)) {
      return setError('Expecting a GitHub URL like https://github.com/owner/repo/pull/123.')
    }
    setError(null)
    link.mutate(
      {
        taskId: task.id,
        githubBranch: task.github_branch,
        githubPrUrl: trimmed,
      },
      {
        onSuccess: () => {
          onLinked?.()
          onClose()
        },
        onError: (err) => setError(err.message),
      },
    )
  }

  const createOnGithub = () => {
    if (!isGithubConnected) return
    const trimmedTitle = title.trim()
    if (!trimmedTitle) return setError('PR title is required.')
    if (!task.github_branch) {
      return setError('Add a branch to the task before opening a PR.')
    }
    setError(null)
    create.mutate(
      {
        taskId: task.id,
        title: trimmedTitle,
        body: body.trim(),
        base,
      },
      {
        onSuccess: (data) => {
          onCreated?.({
            url: data.pull_request.url,
            number: data.pull_request.number,
            state: data.pull_request.state,
          })
          onClose()
        },
        onError: (err) => setError(err.message),
      },
    )
  }

  return {
    mode,
    setMode,
    canCreate,
    url,
    setUrl,
    title,
    setTitle,
    body,
    setBody,
    base,
    setBase,
    branches,
    isBranchesLoading: branchesQuery.isLoading,
    error,
    isCreating: create.isPending,
    isLinking: link.isPending,
    createOnGithub,
    justLink,
  }
}
