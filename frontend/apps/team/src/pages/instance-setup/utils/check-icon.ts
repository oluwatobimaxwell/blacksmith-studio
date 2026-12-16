import { CircleCheck, CircleX, TriangleAlert } from 'lucide-react'

/** Each check status's icon and colour. */
const CHECK_ICON = {
  passed: { icon: CircleCheck, color: 'success' },
  warning: { icon: TriangleAlert, color: 'warning' },
  failed: { icon: CircleX, color: 'danger' },
} as const

/** A status the backend may add later reads as failed. */
export function checkIcon(status: string) {
  return CHECK_ICON[status as keyof typeof CHECK_ICON] ?? CHECK_ICON.failed
}
