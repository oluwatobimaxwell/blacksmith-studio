import { useEffect, useState } from 'react'
import { omit } from 'lodash-es'
import { useCodebaseFile } from '@blacksmith/common/queries/projects'
import { preloadSourceEditor, useToast } from '@blacksmith/ui-kit'
import { useSaveChatFile } from '@/api/hooks/chat'
import { useLiveBranchSync, useLiveFileSave } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'
import { useCodeCommentsContext } from '../components/code-comments/code-comments-context'
import { codebaseSourceOf, type StudioBranch } from '../../utils/studio-branch'
import { FILE_SAVE_REFUSAL, SAVE_ANSWER_MS } from '../utils/file-save-copy'
import { type FileDraft } from '../utils/file-drafts'
import { useSavedFlash } from './use-saved-flash'

/**
 * Editing the open file, for whoever may chat with the teammate, while the machine runs: a save writes it into the
 * machine's tree, to go out with the next push, and the editor stays open on the saved text. Each file keeps its own
 * draft, so moving between files keeps the edits. When the machine's copy moved on since the file was opened, nothing
 * is written: the draft holds that copy's sha256, the file's next read brings the copy, and the person keeps theirs or
 * takes the machine's.
 */
export function useFileEditing(work: StudioBranch, path: string | null) {
  const { project } = useCurrentProject()
  const projectId = project?.id ?? ''
  const canChat = useCodeCommentsContext() !== null
  const machine = useLiveBranchSync(projectId, work.target)
  const { data: file } = useCodebaseFile(codebaseSourceOf(work), path)
  const mutation = useSaveChatFile(work.target)
  const toast = useToast()
  const [drafts, setDrafts] = useState<Record<string, FileDraft>>({})
  const [pending, setPending] = useState<{ saveId: string; path: string; text: string } | null>(null)
  const { savedPath, flash } = useSavedFlash()
  const outcome = useLiveFileSave(projectId, work.target, pending?.saveId ?? null)

  const update = (at: string, change: Partial<FileDraft>) =>
    setDrafts((all) => (all[at] ? { ...all, [at]: { ...all[at], ...change } } : all))
  const refuse = (reason: keyof typeof FILE_SAVE_REFUSAL) =>
    toast({ intent: 'danger', title: 'Not saved', description: FILE_SAVE_REFUSAL[reason] })

  useEffect(() => {
    if (!outcome || !pending) return
    setPending(null)
    if (outcome.outcome === 'saved') {
      update(pending.path, { original: pending.text, openedSha: outcome.sha, conflictSha: undefined })
      flash(pending.path)
    } else if (outcome.outcome === 'changed') {
      update(pending.path, { conflictSha: outcome.theirs_sha })
    } else {
      refuse(outcome.outcome)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome])

  useEffect(() => {
    if (!pending) return
    const timer = setTimeout(() => {
      setPending(null)
      refuse('unanswered')
    }, SAVE_ANSWER_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending])

  const draft = path ? drafts[path] : undefined
  const isText = file?.encoding === 'utf-8' && Boolean(file.sha) && file.path === path
  const canEdit = canChat && isText

  // Fetched while the file is read, so opening the editor does not wait on it.
  useEffect(() => {
    if (canEdit) preloadSourceEditor()
  }, [canEdit])

  const save = (openedSha?: string) => {
    if (!path || !draft) return
    mutation.mutate(
      { path, content: draft.text, opened_sha: openedSha ?? draft.openedSha },
      {
        onSuccess: ({ save_id }) => setPending({ saveId: save_id, path, text: draft.text }),
        onError: (error) => toast({ intent: 'danger', title: 'Not saved', description: error.message }),
      },
    )
  }

  const drop = () => path && setDrafts((all) => omit(all, path))

  return {
    /** The person may edit here, and the file is text. */
    canEdit,
    /** Editing needs a running machine; '' when there is one. */
    needsMachine: machine?.sandbox_id ? '' : 'Start the machine to edit files.',
    draft,
    /** The machine's copy, when a save found it had moved on: its text once the file has been read again, null until. */
    conflict: draft?.conflictSha ? { theirs: file?.sha === draft.conflictSha ? file.content : null } : undefined,
    isDirty: Boolean(draft && draft.text !== draft.original),
    isSaving: mutation.isPending || pending?.path === path,
    /** The open file was saved a moment ago. */
    justSaved: Boolean(path) && savedPath === path,
    /** Open the editor, at `line` when the edit started from one. */
    start: (line = 0) => {
      if (!path || !file || !isText) return
      setDrafts((all) => ({
        ...all,
        [path]: { original: file.content, openedSha: file.sha, text: file.content, startLine: line },
      }))
    },
    change: (text: string) => path && update(path, { text }),
    save: () => save(),
    cancel: drop,
    /** Write this draft over the machine's copy, the one shown beside it. */
    keepMine: () => draft?.conflictSha && save(draft.conflictSha),
    /** Drop the draft for the machine's copy, which the file shows once its tree is read again. */
    takeTheirs: drop,
  }
}

export type FileEditing = ReturnType<typeof useFileEditing>
