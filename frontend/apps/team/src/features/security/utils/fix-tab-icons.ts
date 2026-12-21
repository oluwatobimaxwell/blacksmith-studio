import { BellOff, CircleCheck, ShieldAlert, type LucideIcon } from 'lucide-react'
import type { FixTab } from './fix-tabs'

/** Each tab of the fix plan's icon. */
export const FIX_TAB_ICONS: Record<FixTab, LucideIcon> = {
  open: ShieldAlert,
  fixed: CircleCheck,
  muted: BellOff,
}
