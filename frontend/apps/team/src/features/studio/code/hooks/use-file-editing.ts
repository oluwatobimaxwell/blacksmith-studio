import { useEffect, useState } from 'react'
import { omit } from 'lodash-es'
import { useCodebaseFile, type CodebaseSource } from '@blacksmith/common/queries/projects'
import { preloadSourceEditor, useToast } from '@blacksmith/ui-kit'
import { useSaveChatFile } from '@/api/hooks/chat'
import { useLiveBranchSync, useLiveFileSave } from '@/api/ws-v2'
import { useCurrentProject, useStableCallback } from '@/shared/hooks'
import { useCodeCommentsContext } from '../components/code-comments/code-comments-context'
import type { StudioBranch } from '../../utils/studio-branch'
import { draftKey } from '../utils/draft-key'
import { FILE_SAVE_REFUSAL, SAVE_ANSWER_MS } from '../utils/file-save-copy'
import { type FileDraft } from '../utils/file-drafts'
import { useSavedFlash } from './use-saved-flash'

/**
 * Editing the open file, for whoever may chat with the teammate, while the machine runs: a save writes it into the
 * machine's tree, to go out with the next push, and the editor stays open on the saved text. A file of one of the
 * chat's Studio apps (`app`, its id, read from `source`) is written into the app's folder in the machine and saved as
 * the app's newest. Each file keeps its own draft, so moving between files keeps the edits. When the machine's copy moved on since the file was opened, nothing
 * is written: the draft holds that copy's sha256, the file's next read brings the copy, and the person keeps theirs or
 * takes the machine's. A form over a file, such as an app's details over its manifest, saves its own text and leaves the
 * code editor unloaded (`preloadEditor` off).
 */
export function useFileEditing(
  work: StudioBranch,
  source: CodebaseSource,
  path: string | null,
  app = '',
  { preloadEditor = true } = {},
) {
  const { project } = useCurrentProject()
  const projectId = project?.id ?? ''
  const canChat = useCodeCommentsContext() !== null
  const machine = useLiveBranchSync(projectId, work.target)
  const { data: file, refetch } = useCodebaseFile(source, path)
  const mutation = useSaveChatFile(work.target)
  const key = path ? draftKey(path, app) : null
  const toast = useToast()
  const [drafts, setDrafts] = useState<Record<string, FileDraft>>({})
  const [pending, setPending] = useState<{ saveId: string; key: string; text: string } | null>(null)
  const { savedKey, flash } = useSavedFlash()
  const outcome = useLiveFileSave(projectId, work.target, pending?.saveId ?? null)

  const update = (at: string, change: Partial<FileDraft>) =>
    setDrafts((all) => (all[at] ? { ...all, [at]: { ...all[at], ...change } } : all))
  const refuse = (reason: keyof typeof FILE_SAVE_REFUSAL) =>
    toast({ intent: 'danger', title: 'Not saved', description: FILE_SAVE_REFUSAL[reason] })

  useEffect(() => {
    if (!outcome || !pending) return
    setPending(null)
    if (outcome.outcome === 'saved') {
      update(pending.key, { original: pending.text, openedSha: outcome.sha, conflictSha: undefined })
      flash(pending.key)
    } else if (outcome.outcome === 'changed') {
      update(pending.key, { conflictSha: outcome.theirs_sha })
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

  const draft = key ? drafts[key] : undefined
  const isText = file?.encoding === 'utf-8' && Boolean(file.sha) && file.path === path
  // Any copy read since the one opened is the machine's, whether or not it is the one the save first found.
  const theirs = draft?.conflictSha && isText && file.sha !== draft.openedSha ? file : null
  const canEdit = canChat && isText

  // Fetched while the file is read, so opening the editor does not wait on it.
  useEffect(() => {
    if (canEdit && preloadEditor) preloadSourceEditor()
  }, [canEdit, preloadEditor])

  const save = (openedSha?: string, text = draft?.text) => {
    if (!path || !key || !draft || text === undefined) return
    if (text !== draft.text) update(key, { text })
    mutation.mutate(
      { path, content: text, opened_sha: openedSha ?? draft.openedSha, app: app || null },
      {
        onSuccess: ({ save_id }) => setPending({ saveId: save_id, key, text }),
        onError: (error) => toast({ intent: 'danger', title: 'Not saved', description: error.message }),
      },
    )
  }

  const drop = () => key && setDrafts((all) => omit(all, key))
  // Fixed identity: the file's viewer, which redraws a node per line and token, is handed it.
  const start = useStableCallback((line: number = 0) => {
    if (!key || !file || !isText) return
    setDrafts((all) => ({
      ...all,
      [key]: { original: file.content, openedSha: file.sha, text: file.content, startLine: line },
    }))
  })

  return {
    /** The person may edit here, and the file is text. */
    canEdit,
    /** Editing needs a running machine; '' when there is one. */
    needsMachine: machine?.sandbox_id ? '' : 'Start the machine to edit files.',
    draft,
    /** The machine's copy, when a save found it had moved on: its text once a newer copy than the one opened has been
     *  read, null until; and reading the file again, for when that copy is slow to come. */
    conflict: draft?.conflictSha ? { theirs: theirs?.content ?? null, readAgain: () => void refetch() } : undefined,
    isDirty: Boolean(draft && draft.text !== draft.original),
    isSaving: mutation.isPending || (key !== null && pending?.key === key),
    /** The open file was saved a moment ago. */
    justSaved: key !== null && savedKey === key,
    /** Open the editor, at `line` when the edit started from one. */
    start,
    change: (text: string) => key && update(key, { text }),
    save: () => save(),
    /** Save `text` in the draft's place, which the draft then holds: for a form over the file. */
    saveText: (text: string) => save(undefined, text),
    cancel: drop,
    /** Write this draft over the machine's copy, the one shown beside it. */
    keepMine: () => theirs && save(theirs.sha),
    /** Drop the draft for the machine's copy, which the file shows once its tree is read again. */
    takeTheirs: drop,
    /** Back to the editor with the draft kept, when no other copy can be shown: the next save checks the file as any
     *  save does. */
    backToEditing: () => key && update(key, { conflictSha: undefined }),
  }
}

export type FileEditing = ReturnType<typeof useFileEditing>
