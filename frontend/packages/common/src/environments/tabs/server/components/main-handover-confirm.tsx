import { ConfirmModal } from '@blacksmith/ui-kit'
import type { MainHandoverModel } from '../hooks/use-main-handover'

/** Asked before another manager becomes the main server, as its services with data stop while they move. */
export function MainHandoverConfirm({ handover }: { handover: MainHandoverModel }) {
  return (
    <ConfirmModal
      isOpen={handover.picked !== null}
      onClose={handover.cancel}
      onConfirm={handover.confirm}
      isLoading={handover.isPending}
      title={`Make ${handover.picked?.name ?? 'it'} the main server?`}
      description="Deploys, the router and the image registry move there, and the addresses follow. Services with data stop while their volumes are copied over, then start there."
      confirmLabel="Make it the main server"
    />
  )
}
