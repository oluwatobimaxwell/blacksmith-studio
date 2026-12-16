import type { ReactNode } from 'react'
import { BellOff, CircleCheck, ShieldAlert } from 'lucide-react'
import type { FixTab } from './fix-tabs'

/** Each tab of the fix plan's icon. */
export const FIX_TAB_ICONS: Record<FixTab, ReactNode> = {
  open: <ShieldAlert size={14} aria-hidden />,
  fixed: <CircleCheck size={14} aria-hidden />,
  muted: <BellOff size={14} aria-hidden />,
}
