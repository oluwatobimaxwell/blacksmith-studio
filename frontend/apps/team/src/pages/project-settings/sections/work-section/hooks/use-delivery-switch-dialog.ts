import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { getStatusCode, type Project } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useDeliverySwitch, useDeliverySwitchPreview } from '@/api/hooks/flow'
import { CHANGED_SINCE_READ, DELIVERY_MODES, deliveryModeOf, deliverySwitchLines } from '../utils'

/** Moving the project between Sprints and Flow: its preview, read once the dialog opens, then the switch of exactly
 *  that preview. When the work changed since it was read, the preview is read again and the person checks it anew. */
export function useDeliverySwitchDialog(project: Project) {
  const { isOpen, onOpen, onClose } = useDisclosure()
  const toast = useToast()
  const failed = useFailureToast()('Could not switch how the project runs')
  const preview = useDeliverySwitchPreview(project.id, isOpen)
  const change = useDeliverySwitch(project.id)
  const current = deliveryModeOf(project)
  const plan = preview.data

  const confirm = () => {
    if (!plan) return
    change.mutate(
      { path: { project_id: project.id }, body: { to: plan.to, revision: plan.revision } },
      {
        onSuccess: (done) => {
          onClose()
          toast({ title: DELIVERY_MODES[done.to].done })
        },
        onError: (error) => {
          if (getStatusCode(error) !== 409) return failed(error)
          void preview.refetch()
          toast({ intent: 'warning', title: CHANGED_SINCE_READ })
        },
      },
    )
  }

  return {
    current,
    words: DELIVERY_MODES[current],
    isOpen,
    open: onOpen,
    close: onClose,
    lines: plan ? deliverySwitchLines(plan) : [],
    refusal: plan?.refusal ?? '',
    isReading: preview.isLoading,
    // Only the plan as read now: not while it is read again, nor when that failed.
    canConfirm: !!plan && !plan.refusal && !preview.isFetching && !preview.isError,
    isSwitching: change.isPending,
    confirm,
  }
}

export type DeliverySwitchDialog = ReturnType<typeof useDeliverySwitchDialog>
