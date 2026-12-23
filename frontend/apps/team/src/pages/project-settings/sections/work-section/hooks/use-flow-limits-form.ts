import { useEffect, useMemo, useState } from 'react'
import type { Project } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '@blacksmith/common/utils'
import { useFlowBoard, useFlowSettings, useUpdateFlowSettings } from '@/api/hooks/flow'
import { FLOW_LIMIT_STAGES, flowLimitHelper, limitsOf } from '../utils'

/** A Flow project's stage limits, staged until saved, by somebody who plans its work. Only what changed is sent.
 *  Nothing loads on a project in sprints. */
export function useFlowLimitsForm(project: Project) {
  const flowId = project.is_flow ? project.id : undefined
  const toast = useToast()
  const settings = useFlowSettings(flowId)
  const board = useFlowBoard(flowId)
  const update = useUpdateFlowSettings(project.id)
  const saved = useMemo(() => limitsOf(settings.data), [settings.data])
  const [limits, setLimits] = useState(saved)
  useEffect(() => setLimits(saved), [saved])

  const changed = FLOW_LIMIT_STAGES.filter(({ key }) => limits[key] !== saved[key])
  const fields = FLOW_LIMIT_STAGES.map(({ stage, key }) => ({
    key,
    label: TASK_STATUS_META[stage].label,
    value: limits[key],
    helper: flowLimitHelper(board.data?.stages.find((one) => one.stage === stage)?.limit),
    set: (value: number | null) => setLimits((now) => ({ ...now, [key]: value })),
  }))

  return {
    fields,
    canEdit: project.can_manage_sprints,
    isLoading: settings.isLoading,
    isDirty: changed.length > 0,
    isSubmitting: update.isPending,
    discard: () => setLimits(saved),
    submit: () =>
      update.mutate(
        {
          path: { project_id: project.id },
          body: Object.fromEntries(changed.map(({ key }) => [key, limits[key]])),
        },
        {
          onSuccess: () => toast({ intent: 'success', title: 'Changes saved' }),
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
