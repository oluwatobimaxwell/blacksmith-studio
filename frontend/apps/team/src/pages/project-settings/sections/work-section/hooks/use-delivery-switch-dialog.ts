import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useDeliverySwitch, useDeliverySwitchPreview } from '@/api/hooks/flow'
import { DELIVERY_MODES, deliveryModeOf, deliverySwitchLines } from '../utils'

/** Moving the project between Sprints and Flow: its preview, read once the dialog opens, then the switch. */
export function useDeliverySwitchDialog(project: Project) {
  const { isOpen, onOpen, onClose } = useDisclosure()
  const toast = useToast()
  const failed = useFailureToast()('Could not switch how the project runs')
  const preview = useDeliverySwitchPreview(project.id, isOpen)
  const change = useDeliverySwitch(project.id)
  const current = deliveryModeOf(project)
  const plan = preview.data

  const confirm = () =>
    change.mutate(
      { path: { project_id: project.id } },
      {
        onSuccess: (done) => {
          onClose()
          toast({ title: DELIVERY_MODES[done.to].done })
        },
        onError: failed,
      },
    )

  return {
    current,
    words: DELIVERY_MODES[current],
    isOpen,
    open: onOpen,
    close: onClose,
    lines: plan ? deliverySwitchLines(plan) : [],
    refusal: plan?.refusal ?? '',
    isReading: preview.isLoading,
    canConfirm: !!plan && !plan.refusal,
    isSwitching: change.isPending,
    confirm,
  }
}

export type DeliverySwitchDialog = ReturnType<typeof useDeliverySwitchDialog>
