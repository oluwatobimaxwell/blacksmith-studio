import SharedMaintenanceScreen from '@blacksmith/common/maintenance-screen'
import { SUPPORT_EMAIL } from '@/shared/brand'

export default function MaintenanceScreen() {
  return <SharedMaintenanceScreen supportEmail={SUPPORT_EMAIL} />
}
