import { useMemo } from 'react'
import type { TaskRun } from '@blacksmith/api'
import type { ChatTarget } from '@/api/hooks/chat'
import { useTaskQaChecklist } from '@/shared/components/qa-checklist'

interface Args {
  target: ChatTarget
  runs: readonly TaskRun[]
  /** The QA engineer who writes the cases, by first name. */
  qaName: string
}

/** The ticket's or the chat's checklist, and which QA round's card draws it: the latest. */
export function useStudioQa({ target, runs, qaName }: Args) {
  const qa = useTaskQaChecklist(target)
  const latestRunId = [...runs].reverse().find((run) => run.kind === 'qa')?.id ?? null
  // The context's value: a new object only when something in it changed.
  return useMemo(() => ({ ...qa, target, latestRunId, qaName }), [qa, target, latestRunId, qaName])
}

export type StudioQa = ReturnType<typeof useStudioQa>
