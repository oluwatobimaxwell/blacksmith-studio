import { useMemo, useState } from 'react'
import { isEqual } from 'lodash-es'
import type { AutomaticStagesEnum, Project } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '@blacksmith/common/utils'
import { useFlowBoard, useFlowSettings, useUpdateFlowSettings } from '@/api/hooks/flow'
import {
  AUTOMATIC_STAGE_SWITCHES,
  FLOW_LIMIT_STAGES,
  FLOW_SWITCHES,
  automaticStagesOf,
  flowLimitHelper,
  limitsOf,
  switchesOf,
  withStage,
  type FlowLimits,
  type FlowSwitchKey,
} from '../utils'

/** A Flow project's stage limits and its switches (automatic pulling, moving on when approved, the stages that run by
 *  themselves), staged until saved, by somebody who plans its work. Only what changed is kept and sent, so reading
 *  the settings again while editing keeps the edits. Nothing can be changed until the saved limits are known: a
 *  failed read is said, with a way to try again. Nothing loads on a project in sprints. */
export function useFlowLimitsForm(project: Project) {
  const flowId = project.is_flow ? project.id : undefined
  const toast = useToast()
  const settings = useFlowSettings(flowId)
  const board = useFlowBoard(flowId)
  const update = useUpdateFlowSettings(project.id)
  const saved = useMemo(() => limitsOf(settings.data), [settings.data])
  const [edits, setEdits] = useState<Partial<FlowLimits>>({})
  const savedSwitches = useMemo(() => switchesOf(settings.data), [settings.data])
  const [switchEdits, setSwitchEdits] = useState<Partial<Record<FlowSwitchKey, boolean>>>({})
  const limits = { ...saved, ...edits }
  const isKnown = settings.data !== undefined
  const switchValues = { ...savedSwitches, ...switchEdits }
  const savedAutomatic = useMemo(() => automaticStagesOf(settings.data), [settings.data])
  const [automaticEdit, setAutomaticEdit] = useState<AutomaticStagesEnum[] | null>(null)
  const automatic = automaticEdit ?? savedAutomatic
  const automaticChanged = !isEqual(automatic, savedAutomatic)

  const changed = FLOW_LIMIT_STAGES.filter(({ key }) => limits[key] !== saved[key])
  const changedSwitches = FLOW_SWITCHES.filter(({ key }) => switchValues[key] !== savedSwitches[key])
  const discard = () => {
    setEdits({})
    setSwitchEdits({})
    setAutomaticEdit(null)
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
    switches: [
      ...FLOW_SWITCHES.map(({ key, label, helper }): FlowSettingSwitch => ({
        key,
        label,
        helper,
        value: switchValues[key],
        set: (value: boolean) => setSwitchEdits((now) => ({ ...now, [key]: value })),
      })),
      ...AUTOMATIC_STAGE_SWITCHES.map(({ stage, label, helper }): FlowSettingSwitch => ({
        key: stage,
        label,
        helper,
        value: automatic.includes(stage),
        set: (value: boolean) => setAutomaticEdit(withStage(automatic, stage, value)),
      })),
    ],
    /** Whether this person plans the work, so may change the limits once they are known. */
    mayPlan: project.can_manage_sprints,
    canEdit: project.can_manage_sprints && isKnown,
    isLoading: settings.isLoading,
    loadError: isKnown ? null : (settings.errorMessage ?? null),
    isStale: isKnown && !!settings.errorMessage,
    retry: () => void settings.refetch(),
    isDirty: changed.length > 0 || changedSwitches.length > 0 || automaticChanged,
    isSubmitting: update.isPending,
    discard,
    submit: () =>
      update.mutate(
        {
          path: { project_id: project.id },
          body: {
            ...Object.fromEntries(changed.map(({ key }) => [key, limits[key]])),
            ...Object.fromEntries(changedSwitches.map(({ key }) => [key, switchValues[key]])),
            ...(automaticChanged ? { automatic_stages: automatic } : {}),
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

/** One on/off choice as the settings card shows it. */
type FlowSettingSwitch = { key: string; label: string; helper: string; value: boolean; set: (value: boolean) => void }

export type FlowLimitsForm = ReturnType<typeof useFlowLimitsForm>
