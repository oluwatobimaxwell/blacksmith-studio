import { useCallback, useMemo, useState } from 'react'
import { ModeEnum } from '@blacksmith/api'
import { useGithubConnection, type GithubRepo } from '@blacksmith/common/github'
import { focusOptions } from '@blacksmith/common/identity-options'
import { track } from '@blacksmith/common/measurement'
import { useCreateProject, useProject } from '@blacksmith/common/queries/projects'
import type { CreateRepoFormStatus } from '@blacksmith/common/repo-select'
import {
  createProjectAction,
  createRepoAction,
  EMPTY_SCAFFOLD,
  finishAction,
  mergeScaffold,
  useProvisioning,
} from '@blacksmith/common/setup-wizard'
import type { StackAnswer } from '@blacksmith/common/stack-picker'
import { humanizeRepoName, type Specialization } from '@blacksmith/common/utils'
import { NEW_REPO_FORM_ID, type RepoSource } from '../types'
import { useFinishSetup } from './use-finish-setup'
import { OPEN_PROJECT, setupProgressCopy } from '../utils'

interface Options {
  workspaceId?: string
  /** A project left half set up, opened on its setup. */
  projectId?: string
  onFinished: (projectId: string) => void
}

/**
 * A team project on one page: its repository, one the person has or a new one with starter code if they want it, its
 * name and an optional focus, then setup in place once it is made, and the project opened from there: a team meets no
 * EM, so the server sets it up as it is made, and only a project left unfinished before that is finished on opening.
 * Its archetype and the focus left unpicked are the server's to set: every project in a team's workspace takes the
 * same ones.
 */
export function useTeamSetup({ workspaceId, projectId, onFinished }: Options) {
  const [source, setSource] = useState<RepoSource>('existing')
  const [repo, setRepo] = useState<GithubRepo | null>(null)
  const [typedName, setTypedName] = useState<string | null>(null)
  const [scaffold, setScaffold] = useState(EMPTY_SCAFFOLD)
  const [focus, setFocus] = useState<Specialization | null>(null)
  const [repoForm, setRepoForm] = useState<CreateRepoFormStatus>({ canSubmit: false, isPending: false })
  const [createdId, setCreatedId] = useState<string | null>(projectId ?? null)
  const github = useGithubConnection()
  const create = useCreateProject()
  const created = useProject(createdId ?? undefined)
  const provisioning = useProvisioning(createdId ?? '')
  const focuses = useMemo(focusOptions, [])

  const isNew = source === 'new'
  const name = typedName ?? (repo ? humanizeRepoName(repo.name) : '')
  const canCreate = !!repo && !!name.trim() && (!isNew || scaffold.isAnswered)

  const createProject = () => {
    if (!repo || !canCreate) return
    create.mutate(
      {
        body: {
          name: name.trim(),
          setup_path: 'existing',
          selected_repo_id: repo.id,
          repo_full_name: repo.full_name,
          scaffold_project_type: isNew ? scaffold.projectType : '',
          scaffold_backend_framework: isNew ? scaffold.backendFramework : '',
          scaffold_frontend_framework: isNew ? scaffold.frontendFramework : '',
          // Every project started here is a professional one, whatever the workspace.
          mode: ModeEnum.PROFESSIONAL,
          ...(focus ? { specialization: focus } : {}),
          ...(workspaceId ? { organization: workspaceId } : {}),
        },
      },
      {
        onSuccess: (project) => {
          track('project_setup_created', { source, blueprint: '' })
          setCreatedId(project.id)
        },
        onError: (error) => track('project_setup_failed', { source, reason: error.message }),
      },
    )
  }

  const opened = () => {
    if (createdId) onFinished(createdId)
  }
  const finishing = useFinishSetup({ projectId: createdId ?? '', onFinished: opened })
  const openProject = (isReady: boolean) => {
    track('project_setup_finished', { ready: isReady })
    if (created.data?.setup_status === 'incomplete') finishing.finish()
    else opened()
  }

  return {
    isCreated: !!createdId,
    workspaceId,
    github: { isLoading: github.isLoading, isConnected: !!github.data },

    source,
    /** Another kind of repository starts again: what was picked for the other kind does not carry over. */
    chooseSource: (next: RepoSource) => {
      setSource(next)
      setRepo(null)
      setScaffold(EMPTY_SCAFFOLD)
    },
    repoFullName: repo?.full_name ?? '',
    selectRepo: setRepo,
    changeRepo: () => setRepo(null),
    /** A new repository asks what to write into it first. */
    asksStarterCode: isNew && !!repo,
    scaffold,
    // Called from the starter code's effect, so it keeps one identity.
    chooseScaffold: useCallback(
      (stack: StackAnswer, isAnswer: boolean) => setScaffold((was) => mergeScaffold(was, stack, isAnswer)),
      [],
    ),
    /** Called from the form's effect on every render it reports, so the same status keeps the same state. */
    reportRepoForm: useCallback(
      (next: CreateRepoFormStatus) =>
        setRepoForm((was) => (was.canSubmit === next.canSubmit && was.isPending === next.isPending ? was : next)),
      [],
    ),
    name,
    changeName: setTypedName,
    focus,
    focuses,
    chooseFocus: (value: string) => setFocus(value as Specialization),

    submit:
      isNew && !repo
        ? createRepoAction('Create repository', NEW_REPO_FORM_ID, repoForm)
        : createProjectAction(canCreate, create.isPending, createProject),
    errorMessage: create.error?.message ?? null,

    progress: setupProgressCopy(created.data?.name ?? name, provisioning),
    provisioning,
    openAction: finishAction(provisioning.isReady, openProject, {
      labels: OPEN_PROJECT,
      isLoading: finishing.isFinishing,
    }),
    openError: finishing.errorMessage,
  }
}

export type TeamSetup = ReturnType<typeof useTeamSetup>
