import { useMemo, useState } from 'react'
import type { Project } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '@blacksmith/common/utils'
import { useFlowBoard, useFlowSettings, useUpdateFlowSettings } from '@/api/hooks/flow'
import { FLOW_LIMIT_STAGES, flowLimitHelper, limitsOf, type FlowLimits } from '../utils'

/** A Flow project's stage limits and automatic pulling, staged until saved, by somebody who plans its work. Only what changed is kept and
 *  sent, so reading the settings again while editing keeps the edits. Nothing can be changed until the saved limits
 *  are known: a failed read is said, with a way to try again. Nothing loads on a project in sprints. */
export function useFlowLimitsForm(project: Project) {
  const flowId = project.is_flow ? project.id : undefined
  const toast = useToast()
  const settings = useFlowSettings(flowId)
  const board = useFlowBoard(flowId)
  const update = useUpdateFlowSettings(project.id)
  const saved = useMemo(() => limitsOf(settings.data), [settings.data])
  const [edits, setEdits] = useState<Partial<FlowLimits>>({})
  const [autoPullEdit, setAutoPull] = useState<boolean | null>(null)
  const limits = { ...saved, ...edits }
  const isKnown = settings.data !== undefined
  const savedAutoPull = settings.data?.auto_pull ?? false
  const autoPull = autoPullEdit ?? savedAutoPull

  const changed = FLOW_LIMIT_STAGES.filter(({ key }) => limits[key] !== saved[key])
  const autoPullChanged = autoPull !== savedAutoPull
  const discard = () => {
    setEdits({})
    setAutoPull(null)
  }
  const fields = FLOW_LIMIT_STAGES.map(({ stage, key }) => ({
    key,
    label: TASK_STATUS_META[stage].label,
    value: limits[key],
    helper: flowLimitHelper(board.data?.stages.find((one) => one.stage === stage)?.limit),
    set: (value: number | null) => setEdits((now) => ({ ...now, [key]: value })),
  }))

  return {
    fields,
    autoPull: { value: autoPull, set: setAutoPull },
    /** Whether this person plans the work, so may change the limits once they are known. */
    mayPlan: project.can_manage_sprints,
    canEdit: project.can_manage_sprints && isKnown,
    isLoading: settings.isLoading,
    loadError: isKnown ? null : (settings.errorMessage ?? null),
    isStale: isKnown && !!settings.errorMessage,
    retry: () => void settings.refetch(),
    isDirty: changed.length > 0 || autoPullChanged,
    isSubmitting: update.isPending,
    discard,
    submit: () =>
      update.mutate(
        {
          path: { project_id: project.id },
          body: {
            ...Object.fromEntries(changed.map(({ key }) => [key, limits[key]])),
            ...(autoPullChanged ? { auto_pull: autoPull } : {}),
          },
        },
        {
          onSuccess: () => {
            discard()
            toast({ intent: 'success', title: 'Changes saved' })
          },
          onError: () =>
            toast({
              intent: 'danger',
              title: 'Could not save changes',
              description: 'Something went wrong. Try again in a moment.',
            }),
        },
      ),
  }
}

export type FlowLimitsForm = ReturnType<typeof useFlowLimitsForm>
